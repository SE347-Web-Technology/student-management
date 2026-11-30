package com.grade;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
@Entity
@Table(name = "diem", uniqueConstraints = @UniqueConstraint(columnNames = {"hocsinh_id", "phancong_id", "loai_diem", "thu_tu"}))
public class Diem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "hocsinh_id", nullable = false)
    private Long hocsinhId;

    @Column(name = "phancong_id", nullable = false)
    private Long phancongId;

    @Column(name = "loai_diem", nullable = false)
    private String loaiDiem; // THUONG_XUYEN | GIUA_KY | CUOI_KY

    @Column(name = "thu_tu", columnDefinition = "smallint")
    private Integer thuTu;

    @Column(name = "gia_tri", nullable = false, columnDefinition = "numeric(4,2)")
    private Double giaTri;
}
