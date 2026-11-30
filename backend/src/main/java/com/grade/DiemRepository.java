package com.grade;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DiemRepository extends JpaRepository<Diem, Long> {
    List<Diem> findByHocsinhIdAndPhancongId(Long hocsinhId, Long phancongId);
    List<Diem> findByPhancongId(Long phancongId);
    List<Diem> findByHocsinhId(Long hocsinhId);
    void deleteByHocsinhIdAndPhancongId(Long hocsinhId, Long phancongId);
}
