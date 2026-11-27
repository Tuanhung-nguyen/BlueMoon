package com.bluemoon.entity;

import com.bluemoon.common.enums.PaymentStatus;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "nop_tien",
    uniqueConstraints = @UniqueConstraint(
        name = "uq_nop_tien_khoan_thu_can_ho",
        columnNames = {"khoan_thu_id", "can_ho_id"}
    )
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NopTien {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "khoan_thu_id", nullable = false)
    private KhoanThu khoanThu;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "can_ho_id", nullable = false)
    private CanHo canHo;

    @Column(name = "so_tien_phai_nop", nullable = false, precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal soTienPhaiNop = BigDecimal.ZERO;

    @Column(name = "so_tien_da_nop", nullable = false, precision = 15, scale = 2)
    @Builder.Default
    private BigDecimal soTienDaNop = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false, length = 20)
    @Builder.Default
    private PaymentStatus trangThai = PaymentStatus.CHUA_NOP;

    @Column(name = "ngay_nop")
    private LocalDateTime ngayNop;

    @Column(name = "nguoi_nop", length = 100)
    private String nguoiNop;
}
