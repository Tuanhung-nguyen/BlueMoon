package com.bluemoon.modules.fee.dto;

import com.bluemoon.common.enums.FeeCategory;
import com.bluemoon.common.enums.FeeGroup;
import com.bluemoon.entity.KhoanThu;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FeeResponse {
    private Long id;
    private String tenKhoanThu;
    private FeeCategory loaiKhoanThu;
    private FeeGroup nhomPhi;
    private BigDecimal donGia;
    private String thangNam;
    private LocalDate hanNop;
    private long soHoPhaiNop;
    private long soHoDaNop;
    private BigDecimal tongTienDaThu;

    public static FeeResponse fromEntity(KhoanThu entity, long totalCount, long paidCount, BigDecimal totalCollected) {
        return FeeResponse.builder()
                .id(entity.getId())
                .tenKhoanThu(entity.getTenKhoanThu())
                .loaiKhoanThu(entity.getLoaiKhoanThu())
                .nhomPhi(entity.getNhomPhi())
                .donGia(entity.getDonGia())
                .thangNam(entity.getThangNam())
                .hanNop(entity.getHanNop())
                .soHoPhaiNop(totalCount)
                .soHoDaNop(paidCount)
                .tongTienDaThu(totalCollected != null ? totalCollected : BigDecimal.ZERO)
                .build();
    }
}
