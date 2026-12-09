package com.bluemoon.modules.statistics.dto;

import com.bluemoon.common.enums.FeeGroup;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RevenueByGroupResponse {
    private FeeGroup nhomPhi;
    private String tenNhomPhi;
    private BigDecimal tongPhaiThu;
    private BigDecimal tongDaThu;
    private BigDecimal tongConNo;
    private long soHoDaNop;
    private long soHoChuaNop;
    private double tyLeHoanThanh;
}
