package com.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface LopRepository extends JpaRepository<Lop, Long> {
    List<Lop> findByNamhocId(Long namhocId);
    List<Lop> findByKhoi(Integer khoi);
    List<Lop> findByNamhocIdAndKhoi(Long namhocId, Integer khoi);
    Optional<Lop> findByTenLopAndNamhocId(String tenLop, Long namhocId);
}
