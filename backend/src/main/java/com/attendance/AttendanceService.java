package com.attendance;

import com.catalog.MonHocRepository;
import com.catalog.PhanCongRepository;
import com.catalog.LopRepository;
import com.student.HocSinh;
import com.student.HocSinhRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final DiemDanhRepository diemDanhRepo;
    private final PhanCongRepository phanCongRepo;
    private final HocSinhRepository hocSinhRepo;
    private final LopRepository lopRepo;
    private final MonHocRepository monHocRepo;

    public List<Map<String, Object>> getAttendance(Long phancongId, LocalDate ngay, String buoiHoc) {
        List<DiemDanh> list = diemDanhRepo.findByPhancongIdAndNgayAndBuoiHoc(phancongId, ngay, buoiHoc);

        return list.stream().map(dd -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", dd.getId());
            m.put("hocsinhId", dd.getHocsinhId());
            hocSinhRepo.findById(dd.getHocsinhId()).ifPresent(hs -> m.put("hoTen", hs.getHoTen()));
            m.put("phancongId", dd.getPhancongId());
            m.put("ngay", dd.getNgay());
            m.put("buoiHoc", dd.getBuoiHoc());
            m.put("trangThai", dd.getTrangThai());
            return m;
        }).collect(Collectors.toList());
    }

    @Transactional
    public List<DiemDanh> saveBatch(List<Map<String, Object>> rows) {
        List<DiemDanh> saved = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            Long hocsinhId = toLong(row.get("hocsinhId"));
            Long phancongId = toLong(row.get("phancongId"));
            LocalDate ngay = LocalDate.parse(String.valueOf(row.get("ngay")));
            String buoiHoc = String.valueOf(row.get("buoiHoc"));
            String trangThai = String.valueOf(row.get("trangThai"));

            DiemDanh dd = diemDanhRepo
                    .findByHocsinhIdAndPhancongIdAndNgayAndBuoiHoc(hocsinhId, phancongId, ngay, buoiHoc)
                    .orElse(new DiemDanh());

            dd.setHocsinhId(hocsinhId);
            dd.setPhancongId(phancongId);
            dd.setNgay(ngay);
            dd.setBuoiHoc(buoiHoc);
            dd.setTrangThai(trangThai);
            saved.add(diemDanhRepo.save(dd));
        }
        return saved;
    }

    public List<Map<String, Object>> getByStudent(Long hocsinhId) {
        List<DiemDanh> list = diemDanhRepo.findByHocsinhId(hocsinhId);
        return list.stream().map(dd -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", dd.getId());
            m.put("hocsinhId", dd.getHocsinhId());
            m.put("phancongId", dd.getPhancongId());
            phanCongRepo.findById(dd.getPhancongId()).ifPresent(pc ->
                    monHocRepo.findById(pc.getMonhocId()).ifPresent(mh -> m.put("tenMon", mh.getTenMon()))
            );
            m.put("ngay", dd.getNgay());
            m.put("buoiHoc", dd.getBuoiHoc());
            m.put("trangThai", dd.getTrangThai());
            return m;
        }).collect(Collectors.toList());
    }

    private Long toLong(Object o) {
        if (o instanceof Number) return ((Number) o).longValue();
        return Long.parseLong(String.valueOf(o));
    }
}
