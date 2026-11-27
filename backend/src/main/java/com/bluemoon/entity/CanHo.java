package com.bluemoon.entity;

import com.bluemoon.common.enums.ApartmentStatus;
import com.bluemoon.common.enums.ApartmentType;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "can_ho")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CanHo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ma_phong", nullable = false, unique = true, length = 20)
    private String maPhong;

    @Column(nullable = false)
    private Integer tang;

    @Column(name = "dien_tich", nullable = false, precision = 10, scale = 2)
    private BigDecimal dienTich;

    @Enumerated(EnumType.STRING)
    @Column(name = "loai_can_ho", nullable = false, length = 20)
    private ApartmentType loaiCanHo;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false, length = 20)
    @Builder.Default
    private ApartmentStatus trangThai = ApartmentStatus.TRONG;
}
