package com.bluemoon.entity;

import com.bluemoon.common.enums.ResidentStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "nhan_khau")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NhanKhau {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "can_ho_id", nullable = false)
    private CanHo canHo;

    @Column(name = "ho_ten", nullable = false, length = 100)
    private String hoTen;

    @Column(name = "ngay_sinh")
    private LocalDate ngaySinh;

    @Column(name = "gioi_tinh", length = 10)
    private String gioiTinh;

    @Column(unique = true, length = 20)
    private String cccd;

    @Column(name = "so_dien_thoai", length = 20)
    private String soDienThoai;

    @Column(name = "quan_he_chu_ho", nullable = false, length = 50)
    private String quanHeChuHo;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai_cu_tru", nullable = false, length = 20)
    @Builder.Default
    private ResidentStatus trangThaiCuTru = ResidentStatus.THUONG_TRU;
}
