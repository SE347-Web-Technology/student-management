package com.grade;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface DiemRepository extends JpaRepository<Diem, Long> {
    List<Diem> findByHocsinhIdAndPhancongId(Long hocsinhId, Long phancongId);
    List<Diem> findByPhancongId(Long phancongId);
    List<Diem> findByHocsinhId(Long hocsinhId);

    @Modifying
    @Query("DELETE FROM Diem d WHERE d.hocsinhId = :hocsinhId AND d.phancongId = :phancongId")
    void deleteByHocsinhIdAndPhancongId(Long hocsinhId, Long phancongId);
}
