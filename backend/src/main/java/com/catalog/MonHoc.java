package com.catalog;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
@Entity
@Table(name = "monhoc", uniqueConstraints = @UniqueConstraint(columnNames = {"ten_mon", "khoi_ap_dung"}))
public class MonHoc {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ten_mon", nullable = false)
    private String tenMon;

    @Column(name = "khoi_ap_dung", nullable = false, columnDefinition = "smallint")
    private Integer khoiApDung;
}
