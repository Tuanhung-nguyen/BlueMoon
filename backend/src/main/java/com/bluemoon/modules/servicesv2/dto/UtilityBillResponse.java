package com.bluemoon.modules.servicesv2.dto;

import com.bluemoon.common.enums.FeeGroup;
import com.bluemoon.common.enums.PaymentStatus;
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
public class UtilityBillResponse {
    private Long id;
    private Long khoanThuId;
    private String tenKhoanThu;
    private FeeGroup nhomPhi;
    private String thangNam;
    private LocalDate hanNop;
    private Long canHoId;
    private String maPhong;
    private BigDecimal soTienPhaiNop;
    private BigDecimal soTienDaNop;
    private PaymentStatus trangThai;
    private LocalDateTime ngayNop;
    private String nguoiNop;
}
