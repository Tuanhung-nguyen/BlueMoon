package com.bluemoon.modules.servicesv2.dto;

import com.bluemoon.common.enums.FeeGroup;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UtilityImportResponse {
    private Long khoanThuId;
    private String tenKhoanThu;
    private FeeGroup nhomPhi;
    private String thangNam;
    private int soHoDaCapNhat;
    private BigDecimal tongTien;
    private List<UtilityBillResponse> danhSach;
}
