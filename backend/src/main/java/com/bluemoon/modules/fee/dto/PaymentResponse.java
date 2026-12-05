package com.bluemoon.modules.fee.dto;

import com.bluemoon.common.enums.FeeCategory;
import com.bluemoon.common.enums.FeeGroup;
import com.bluemoon.common.enums.PaymentStatus;
import com.bluemoon.entity.CanHo;
import com.bluemoon.entity.KhoanThu;
import com.bluemoon.entity.NopTien;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentResponse {
    private Long id;
    private Long khoanThuId;
    private String tenKhoanThu;
    private FeeCategory loaiKhoanThu;
    private FeeGroup nhomPhi;
    private String thangNam;
    private LocalDate hanNop;
    private Long canHoId;
    private String maPhong;
    private Integer tang;
    private BigDecimal dienTich;
    private BigDecimal soTienPhaiNop;
    private BigDecimal soTienDaNop;
    private PaymentStatus trangThai;
    private LocalDateTime ngayNop;
    private String nguoiNop;

    public static PaymentResponse fromEntity(NopTien entity) {
        KhoanThu khoanThu = entity.getKhoanThu();
        CanHo canHo = entity.getCanHo();

        return PaymentResponse.builder()
                .id(entity.getId())
                .khoanThuId(khoanThu.getId())
                .tenKhoanThu(khoanThu.getTenKhoanThu())
                .loaiKhoanThu(khoanThu.getLoaiKhoanThu())
                .nhomPhi(khoanThu.getNhomPhi())
                .thangNam(khoanThu.getThangNam())
                .hanNop(khoanThu.getHanNop())
                .canHoId(canHo.getId())
                .maPhong(canHo.getMaPhong())
                .tang(canHo.getTang())
                .dienTich(canHo.getDienTich())
                .soTienPhaiNop(entity.getSoTienPhaiNop())
                .soTienDaNop(entity.getSoTienDaNop())
                .trangThai(entity.getTrangThai())
                .ngayNop(entity.getNgayNop())
                .nguoiNop(entity.getNguoiNop())
                .build();
    }
}
