package com.discipline;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

@Getter @Setter
@Entity
@Table(name = "kyluat")
public class KyLuat {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "hocsinh_id", nullable = false)
    private Long hocsinhId;

    @Column(name = "loai", nullable = false)
    private String loai; // KY_LUAT | KHEN_THUONG

    @Column(name = "noi_dung", nullable = false, columnDefinition = "TEXT")
    private String noiDung;

    @Column(name = "hinh_thuc")
    private String hinhThuc;

    @Column(name = "ngay_ghinhan", nullable = false)
    private LocalDate ngayGhinhan;

    @Column(name = "nguoi_ghinhan_id", nullable = false)
    private Long nguoiGhinhanId;

    @Column(name = "nguoi_xacnhan_id")
    private Long nguoiXacnhanId;
}
