package com.attendance;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface DiemDanhRepository extends JpaRepository<DiemDanh, Long> {
    List<DiemDanh> findByPhancongIdAndNgayAndBuoiHoc(Long phancongId, LocalDate ngay, String buoiHoc);
    List<DiemDanh> findByHocsinhId(Long hocsinhId);
    Optional<DiemDanh> findByHocsinhIdAndPhancongIdAndNgayAndBuoiHoc(Long hocsinhId, Long phancongId, LocalDate ngay, String buoiHoc);
}
