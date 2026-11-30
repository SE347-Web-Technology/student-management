package com.attendance;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

@Getter @Setter
@Entity
@Table(name = "diemdanh", uniqueConstraints = @UniqueConstraint(columnNames = {"hocsinh_id", "phancong_id", "ngay", "buoi_hoc"}))
public class DiemDanh {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "hocsinh_id", nullable = false)
    private Long hocsinhId;

    @Column(name = "phancong_id", nullable = false)
    private Long phancongId;

    @Column(name = "ngay", nullable = false)
    private LocalDate ngay;

    @Column(name = "buoi_hoc", nullable = false)
    private String buoiHoc; // SANG | CHIEU

    @Column(name = "trang_thai", nullable = false)
    private String trangThai; // CO_MAT | VANG_CO_PHEP | VANG_KHONG_PHEP
}
