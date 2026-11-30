package com.grade;

import com.catalog.*;
import com.student.HocSinh;
import com.student.HocSinhRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class GradeService {

    private final DiemRepository diemRepo;
    private final PhanCongRepository phanCongRepo;
    private final LopRepository lopRepo;
    private final MonHocRepository monHocRepo;
    private final HocSinhRepository hocSinhRepo;
    private final QuyDinhRepository quyDinhRepo;

    // ===================== TRA CỨU BẢNG ĐIỂM =====================

    public List<Map<String, Object>> getGrades(Long lopId, Long monhocId, Integer hocky) {
        // Lọc phân công theo lopId, monhocId, hocky
        List<PhanCong> pcList = phanCongRepo.findAll().stream()
                .filter(pc -> (lopId == null || pc.getLopId().equals(lopId))
                        && (monhocId == null || pc.getMonhocId().equals(monhocId))
                        && (hocky == null || pc.getHocky().equals(hocky)))
                .collect(Collectors.toList());

        List<Map<String, Object>> result = new ArrayList<>();

        for (PhanCong pc : pcList) {
            List<HocSinh> students = hocSinhRepo.findByLopId(pc.getLopId());
            Lop lop = lopRepo.findById(pc.getLopId()).orElse(null);
            MonHoc mon = monHocRepo.findById(pc.getMonhocId()).orElse(null);

            for (HocSinh hs : students) {
                result.add(buildGradeRow(hs, pc, lop, mon));
            }
        }
        return result;
    }

    public List<Map<String, Object>> getByStudent(Long hocsinhId, Integer hocky) {
        HocSinh hs = hocSinhRepo.findById(hocsinhId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy học sinh"));

        List<PhanCong> pcList = phanCongRepo.findAll().stream()
                .filter(pc -> pc.getLopId().equals(hs.getLopId())
                        && (hocky == null || pc.getHocky().equals(hocky)))
                .collect(Collectors.toList());

        return pcList.stream().map(pc -> {
            Lop lop = lopRepo.findById(pc.getLopId()).orElse(null);
            MonHoc mon = monHocRepo.findById(pc.getMonhocId()).orElse(null);
            return buildGradeRow(hs, pc, lop, mon);
        }).collect(Collectors.toList());
    }

    private Map<String, Object> buildGradeRow(HocSinh hs, PhanCong pc, Lop lop, MonHoc mon) {
        List<Diem> allScores = diemRepo.findByHocsinhIdAndPhancongId(hs.getId(), pc.getId());

        List<Double> tx = allScores.stream()
                .filter(d -> "THUONG_XUYEN".equals(d.getLoaiDiem()))
                .sorted(Comparator.comparing(Diem::getThuTu))
                .map(Diem::getGiaTri).collect(Collectors.toList());

        Double gk = allScores.stream().filter(d -> "GIUA_KY".equals(d.getLoaiDiem()))
                .map(Diem::getGiaTri).findFirst().orElse(null);
        Double ck = allScores.stream().filter(d -> "CUOI_KY".equals(d.getLoaiDiem()))
                .map(Diem::getGiaTri).findFirst().orElse(null);

        Double dtb = calcAverage(tx, gk, ck);
        String xepLoai = classify(dtb);
        double threshold = getPassThreshold();

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("hocsinhId", hs.getId());
        m.put("hoTen", hs.getHoTen());
        m.put("lopId", lop != null ? lop.getId() : null);
        m.put("tenLop", lop != null ? lop.getTenLop() : null);
        m.put("monhocId", mon != null ? mon.getId() : null);
        m.put("tenMon", mon != null ? mon.getTenMon() : null);
        m.put("hocky", pc.getHocky());
        m.put("thuongXuyen", tx);
        m.put("giuaKy", gk);
        m.put("cuoiKy", ck);
        m.put("diemTrungBinh", dtb);
        m.put("xepLoai", xepLoai);
        m.put("dat", dtb != null && dtb >= threshold);
        return m;
    }

    // ===================== LƯU BẢNG ĐIỂM (BATCH) =====================

    @Transactional
    public List<Map<String, Object>> saveBatch(List<Map<String, Object>> rows) {
        for (Map<String, Object> row : rows) {
            Long hocsinhId = toLong(row.get("hocsinhId"));
            Long phancongId = toLong(row.get("phancongId"));

            // Xóa điểm cũ rồi lưu lại
            diemRepo.deleteByHocsinhIdAndPhancongId(hocsinhId, phancongId);

            // Thường xuyên
            List<?> txList = (List<?>) row.get("thuongXuyen");
            if (txList != null) {
                for (int i = 0; i < txList.size(); i++) {
                    Diem d = new Diem();
                    d.setHocsinhId(hocsinhId);
                    d.setPhancongId(phancongId);
                    d.setLoaiDiem("THUONG_XUYEN");
                    d.setThuTu(i + 1);
                    d.setGiaTri(toDouble(txList.get(i)));
                    diemRepo.save(d);
                }
            }

            // Giữa kỳ
            if (row.get("giuaKy") != null) {
                Diem d = new Diem();
                d.setHocsinhId(hocsinhId);
                d.setPhancongId(phancongId);
                d.setLoaiDiem("GIUA_KY");
                d.setThuTu(1);
                d.setGiaTri(toDouble(row.get("giuaKy")));
                diemRepo.save(d);
            }

            // Cuối kỳ
            if (row.get("cuoiKy") != null) {
                Diem d = new Diem();
                d.setHocsinhId(hocsinhId);
                d.setPhancongId(phancongId);
                d.setLoaiDiem("CUOI_KY");
                d.setThuTu(1);
                d.setGiaTri(toDouble(row.get("cuoiKy")));
                diemRepo.save(d);
            }
        }

        // Trả lại bảng điểm đã tính
        List<Map<String, Object>> result = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            Long hocsinhId = toLong(row.get("hocsinhId"));
            Long phancongId = toLong(row.get("phancongId"));
            PhanCong pc = phanCongRepo.findById(phancongId).orElseThrow();
            HocSinh hs = hocSinhRepo.findById(hocsinhId).orElseThrow();
            Lop lop = lopRepo.findById(pc.getLopId()).orElse(null);
            MonHoc mon = monHocRepo.findById(pc.getMonhocId()).orElse(null);
            result.add(buildGradeRow(hs, pc, lop, mon));
        }
        return result;
    }

    // ===================== BÁO CÁO =====================

    public List<Map<String, Object>> getSubjectReport(Long monhocId, Integer hocky) {
        List<Map<String, Object>> grades = getGrades(null, monhocId, hocky);

        Map<String, Map<String, Object>> byClass = new LinkedHashMap<>();
        for (Map<String, Object> g : grades) {
            String tenLop = (String) g.get("tenLop");
            byClass.putIfAbsent(tenLop, new LinkedHashMap<>(Map.of("tenLop", tenLop, "siSo", 0, "soDat", 0)));
            byClass.get(tenLop).merge("siSo", 1, (a, b) -> (int) a + (int) b);
            if (Boolean.TRUE.equals(g.get("dat")))
                byClass.get(tenLop).merge("soDat", 1, (a, b) -> (int) a + (int) b);
        }

        byClass.forEach((k, v) -> {
            int siSo = (int) v.get("siSo");
            int soDat = (int) v.get("soDat");
            v.put("tyLeDat", siSo > 0 ? Math.round((double) soDat / siSo * 100) + "%" : "0%");
        });

        return new ArrayList<>(byClass.values());
    }

    public List<Map<String, Object>> getSemesterReport(Integer hocky) {
        List<Map<String, Object>> grades = getGrades(null, null, hocky);

        Map<Long, Map<String, Object>> byStudent = new LinkedHashMap<>();
        for (Map<String, Object> g : grades) {
            Long hsId = toLong(g.get("hocsinhId"));
            byStudent.putIfAbsent(hsId, new LinkedHashMap<>(Map.of(
                    "id", hsId,
                    "hoTen", g.get("hoTen"),
                    "tenLop", g.get("tenLop"),
                    "scores", new ArrayList<>()
            )));
            Double dtb = (Double) g.get("diemTrungBinh");
            if (dtb != null) ((List<Double>) byStudent.get(hsId).get("scores")).add(dtb);
        }

        return byStudent.values().stream().map(info -> {
            List<Double> scores = (List<Double>) info.get("scores");
            Double avg = scores.isEmpty() ? null
                    : Math.round(scores.stream().mapToDouble(d -> d).average().orElse(0) * 10.0) / 10.0;
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", info.get("id"));
            row.put("hoTen", info.get("hoTen"));
            row.put("tenLop", info.get("tenLop"));
            row.put("diemTbHk", avg != null ? avg : "Chưa đủ điểm");
            row.put("xepLoai", classify(avg));
            return row;
        }).collect(Collectors.toList());
    }

    // ===================== HELPER =====================

    private Double calcAverage(List<Double> tx, Double gk, Double ck) {
        if (gk == null || ck == null) return null;
        List<Double> txValid = tx.stream().filter(Objects::nonNull).collect(Collectors.toList());
        double sum = txValid.stream().mapToDouble(d -> d).sum() + gk * 2 + ck * 3;
        double weight = txValid.size() + 5;
        return Math.round(sum / weight * 10.0) / 10.0;
    }

    private String classify(Double avg) {
        if (avg == null) return "Chưa đủ điểm";
        if (avg >= 8.0) return "Giỏi";
        if (avg >= 6.5) return "Khá";
        if (avg >= 5.0) return "Trung bình";
        return "Yếu";
    }

    private double getPassThreshold() {
        return quyDinhRepo.findById("diemDatMon")
                .map(q -> Double.parseDouble(q.getGiaTri())).orElse(5.0);
    }

    private Long toLong(Object o) {
        if (o instanceof Number) return ((Number) o).longValue();
        return Long.parseLong(String.valueOf(o));
    }

    private Double toDouble(Object o) {
        if (o instanceof Number) return ((Number) o).doubleValue();
        return Double.parseDouble(String.valueOf(o));
    }
}
