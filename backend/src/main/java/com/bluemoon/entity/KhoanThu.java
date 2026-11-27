package com.bluemoon.entity;

import com.bluemoon.common.enums.FeeCategory;
import com.bluemoon.common.enums.FeeGroup;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "khoan_thu")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KhoanThu {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ten_khoan_thu", nullable = false, length = 200)
    private String tenKhoanThu;

    @Enumerated(EnumType.STRING)
    @Column(name = "loai_khoan_thu", nullable = false, length = 20)
    private FeeCategory loaiKhoanThu;

    @Enumerated(EnumType.STRING)
    @Column(name = "nhom_phi", nullable = false, length = 20)
    private FeeGroup nhomPhi;

    @Column(name = "don_gia", precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal donGia = BigDecimal.ZERO;

    @Column(name = "thang_nam", nullable = false, length = 7)
    private String thangNam;

    @Column(name = "han_nop")
    private LocalDate hanNop;
}
