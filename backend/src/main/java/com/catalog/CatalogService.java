package com.catalog;

import com.student.HocSinh;
import com.student.HocSinhRepository;
import com.teacher.GiaoVien;
import com.teacher.GiaoVienRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CatalogService {

    private final NamHocRepository namHocRepo;
    private final LopRepository lopRepo;
    private final MonHocRepository monHocRepo;
    private final PhanCongRepository phanCongRepo;
    private final QuyDinhRepository quyDinhRepo;
    private final HocSinhRepository hocSinhRepo;
    private final GiaoVienRepository giaoVienRepo;

    // ===================== NĂM HỌC =====================

    public List<NamHoc> getYears() {
        return namHocRepo.findAll();
    }

    public NamHoc createYear(NamHoc body) {
        if (body.getNgayKetthuc().isBefore(body.getNgayBatdau()))
            throw new IllegalArgumentException("Ngày kết thúc phải sau ngày bắt đầu");
        return namHocRepo.save(body);
    }

    // ===================== LỚP HỌC =====================

    public List<Map<String, Object>> getClasses(Long namhocId, Integer khoi) {
        List<Lop> list;
        if (namhocId != null && khoi != null) list = lopRepo.findByNamhocIdAndKhoi(namhocId, khoi);
        else if (namhocId != null)             list = lopRepo.findByNamhocId(namhocId);
        else if (khoi != null)                 list = lopRepo.findByKhoi(khoi);
        else                                   list = lopRepo.findAll();

        return list.stream().map(this::enrichLop).collect(Collectors.toList());
    }

    private Map<String, Object> enrichLop(Lop lop) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", lop.getId());
        m.put("tenLop", lop.getTenLop());
        m.put("khoi", lop.getKhoi());
        m.put("namhocId", lop.getNamhocId());
        namHocRepo.findById(lop.getNamhocId()).ifPresent(y -> m.put("tenNamhoc", y.getTenNamhoc()));
        m.put("gvcnId", lop.getGvcnId());
        if (lop.getGvcnId() != null) {
            giaoVienRepo.findById(lop.getGvcnId())
                    .ifPresent(gv -> m.put("tenGvcn", gv.getHoTen()));
        } else {
            m.put("tenGvcn", "Chưa phân công");
        }
        m.put("siSo", hocSinhRepo.countByLopId(lop.getId()));
        return m;
    }

    public Map<String, Object> createClass(Lop body) {
        lopRepo.findByTenLopAndNamhocId(body.getTenLop(), body.getNamhocId())
                .ifPresent(c -> { throw new IllegalStateException("Tên lớp đã tồn tại trong năm học này"); });
        return enrichLop(lopRepo.save(body));
    }

    public Map<String, Object> updateClass(Long id, Lop body) {
        Lop lop = lopRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy lớp"));
        if (body.getTenLop() != null) lop.setTenLop(body.getTenLop());
        if (body.getGvcnId() != null) lop.setGvcnId(body.getGvcnId());
        return enrichLop(lopRepo.save(lop));
    }

    @Transactional
    public void assignStudents(Long classId, List<Long> studentIds) {
        Lop lop = lopRepo.findById(classId).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy lớp"));
        int siSoToiDa = getSiSoToiDa();
        long current = hocSinhRepo.countByLopId(classId);
        if (current + studentIds.size() > siSoToiDa)
            throw new IllegalStateException("Lớp vượt sĩ số tối đa (" + siSoToiDa + " học sinh)");

        List<HocSinh> students = hocSinhRepo.findAllById(studentIds);
        students.forEach(s -> s.setLopId(classId));
        hocSinhRepo.saveAll(students);
    }

    private int getSiSoToiDa() {
        return quyDinhRepo.findById("siSoToiDa")
                .map(q -> Integer.parseInt(q.getGiaTri()))
                .orElse(40);
    }

    // ===================== MÔN HỌC =====================

    public List<MonHoc> getSubjects(Integer khoi) {
        return khoi != null ? monHocRepo.findByKhoiApDung(khoi) : monHocRepo.findAll();
    }

    public MonHoc createSubject(MonHoc body) {
        return monHocRepo.save(body);
    }

    // ===================== PHÂN CÔNG =====================

    public List<Map<String, Object>> getAssignments(Long lopId, Integer hocky, Long giaovienId) {
        List<PhanCong> list;
        if (lopId != null && hocky != null) list = phanCongRepo.findByLopIdAndHocky(lopId, hocky);
        else if (giaovienId != null && hocky != null) list = phanCongRepo.findByGiaovienIdAndHocky(giaovienId, hocky);
        else if (lopId != null)       list = phanCongRepo.findByLopId(lopId);
        else if (giaovienId != null)  list = phanCongRepo.findByGiaovienId(giaovienId);
        else                          list = phanCongRepo.findAll();

        return list.stream().map(this::enrichPhanCong).collect(Collectors.toList());
    }

    private Map<String, Object> enrichPhanCong(PhanCong pc) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", pc.getId());
        m.put("lopId", pc.getLopId());
        lopRepo.findById(pc.getLopId()).ifPresent(l -> m.put("tenLop", l.getTenLop()));
        m.put("monhocId", pc.getMonhocId());
        monHocRepo.findById(pc.getMonhocId()).ifPresent(mh -> m.put("tenMon", mh.getTenMon()));
        m.put("giaovienId", pc.getGiaovienId());
        giaoVienRepo.findById(pc.getGiaovienId()).ifPresent(gv -> m.put("tenGiaovien", gv.getHoTen()));
        m.put("hocky", pc.getHocky());
        return m;
    }

    public Map<String, Object> createAssignment(PhanCong body) {
        phanCongRepo.findByMonhocIdAndLopIdAndHocky(body.getMonhocId(), body.getLopId(), body.getHocky())
                .ifPresent(p -> { throw new IllegalStateException("Lớp và môn này đã có giáo viên phụ trách trong học kỳ"); });
        return enrichPhanCong(phanCongRepo.save(body));
    }

    // ===================== QUY ĐỊNH =====================

    public Map<String, Object> getRules() {
        Map<String, Object> rules = new LinkedHashMap<>();
        quyDinhRepo.findAll().forEach(q -> {
            try { rules.put(q.getKhoa(), Double.parseDouble(q.getGiaTri())); }
            catch (NumberFormatException e) { rules.put(q.getKhoa(), q.getGiaTri()); }
        });
        return rules;
    }

    @Transactional
    public Map<String, Object> updateRules(Map<String, Object> payload) {
        payload.forEach((key, val) -> {
            QuyDinh qd = quyDinhRepo.findById(key).orElse(new QuyDinh());
            qd.setKhoa(key);
            qd.setGiaTri(String.valueOf(val));
            quyDinhRepo.save(qd);
        });
        return getRules();
    }
}
