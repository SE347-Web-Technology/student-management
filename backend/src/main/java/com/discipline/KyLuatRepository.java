package com.discipline;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface KyLuatRepository extends JpaRepository<KyLuat, Long> {
    List<KyLuat> findByHocsinhId(Long hocsinhId);
    List<KyLuat> findByLoai(String loai);
    List<KyLuat> findByHocsinhIdAndLoai(Long hocsinhId, String loai);
}
