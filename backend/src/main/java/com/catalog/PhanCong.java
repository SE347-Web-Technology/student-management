package com.catalog;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
@Entity
@Table(name = "phancong", uniqueConstraints = @UniqueConstraint(columnNames = {"monhoc_id", "lop_id", "hocky"}))
public class PhanCong {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "monhoc_id", nullable = false)
    private Long monhocId;

    @Column(name = "lop_id", nullable = false)
    private Long lopId;

    @Column(name = "giaovien_id", nullable = false)
    private Long giaovienId;

    @Column(name = "hocky", nullable = false, columnDefinition = "smallint")
    private Integer hocky;
}
