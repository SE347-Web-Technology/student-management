package com.catalog;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
@Entity
@Table(name = "quydinh")
public class QuyDinh {
    @Id
    @Column(name = "khoa")
    private String khoa;

    @Column(name = "gia_tri", nullable = false)
    private String giaTri;
}
