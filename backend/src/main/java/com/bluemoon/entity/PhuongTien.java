package com.bluemoon.entity;

import com.bluemoon.common.enums.VehicleStatus;
import com.bluemoon.common.enums.VehicleType;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "phuong_tien")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PhuongTien {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "can_ho_id", nullable = false)
    private CanHo canHo;

    @Column(name = "bien_so", nullable = false, unique = true, length = 20)
    private String bienSo;

    @Enumerated(EnumType.STRING)
    @Column(name = "loai_xe", nullable = false, length = 20)
    private VehicleType loaiXe;

    @Column(name = "ten_xe", length = 100)
    private String tenXe;

    @Column(name = "ngay_dang_ky", nullable = false)
    private LocalDate ngayDangKy;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false, length = 20)
    @Builder.Default
    private VehicleStatus trangThai = VehicleStatus.DANG_SU_DUNG;
}
