package com.catalog;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

@Getter @Setter
@Entity
@Table(name = "namhoc")
public class NamHoc {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ten_namhoc", nullable = false, unique = true)
    private String tenNamhoc;

    @Column(name = "ngay_batdau", nullable = false)
    private LocalDate ngayBatdau;

    @Column(name = "ngay_ketthuc", nullable = false)
    private LocalDate ngayKetthuc;
}
