package com.student;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HocSinhRepository extends JpaRepository<HocSinh, Long> {
    List<HocSinh> findByLopId(Long lopId);
    long countByLopId(Long lopId);
}
