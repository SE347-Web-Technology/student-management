package com.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MonHocRepository extends JpaRepository<MonHoc, Long> {
    List<MonHoc> findByKhoiApDung(Integer khoiApDung);
}
