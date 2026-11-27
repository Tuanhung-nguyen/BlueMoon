package com.bluemoon.entity;

import com.bluemoon.common.enums.MovementType;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "lich_su_bien_dong")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LichSuBienDong {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nhan_khau_id", nullable = false)
    private NhanKhau nhanKhau;

    @Enumerated(EnumType.STRING)
    @Column(name = "loai_bien_dong", nullable = false, length = 20)
    private MovementType loaiBienDong;

    @Column(name = "ngay_bat_dau", nullable = false)
    private LocalDate ngayBatDau;

    @Column(name = "ngay_ket_thuc")
    private LocalDate ngayKetThuc;

    @Column(name = "ghi_chu", columnDefinition = "TEXT")
    private String ghiChu;
}
