package com.bluemoon.modules.statistics.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardSummaryResponse {
    private String thangNam;

    private long tongCanHo;
    private long canHoDangO;
    private long canHoTrong;

    private long tongNhanKhau;
    private long nhanKhauThuongTru;
    private long nhanKhauTamTru;
    private long nhanKhauTamVang;

    private long tongPhuongTien;
    private long soXeMay;
    private long soOTo;

    private BigDecimal tongPhaiThu;
    private BigDecimal tongDaThu;
    private BigDecimal tongConNo;
    private long soHoChuaNop;
    private double tyLeHoanThanh;
}
