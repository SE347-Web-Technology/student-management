package com.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PhanCongRepository extends JpaRepository<PhanCong, Long> {
    List<PhanCong> findByLopId(Long lopId);
    List<PhanCong> findByGiaovienId(Long giaovienId);
    List<PhanCong> findByLopIdAndHocky(Long lopId, Integer hocky);
    List<PhanCong> findByGiaovienIdAndHocky(Long giaovienId, Integer hocky);
    Optional<PhanCong> findByMonhocIdAndLopIdAndHocky(Long monhocId, Long lopId, Integer hocky);
}
