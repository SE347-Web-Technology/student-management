package com.catalog;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
@Entity
@Table(name = "lop", uniqueConstraints = @UniqueConstraint(columnNames = {"ten_lop", "namhoc_id"}))
public class Lop {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ten_lop", nullable = false)
    private String tenLop;

    @Column(name = "khoi", nullable = false, columnDefinition = "smallint")
    private Integer khoi;

    @Column(name = "namhoc_id", nullable = false)
    private Long namhocId;

    @Column(name = "gvcn_id")
    private Long gvcnId;
}
