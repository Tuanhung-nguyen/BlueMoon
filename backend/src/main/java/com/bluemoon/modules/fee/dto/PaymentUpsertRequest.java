package com.bluemoon.modules.fee.dto;

import com.bluemoon.common.enums.PaymentStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class PaymentUpsertRequest {

    private Long khoanThuId;

    private Long canHoId;

    @DecimalMin(value = "0.0", inclusive = true, message = "Số tiền phải nộp không được âm")
    private BigDecimal soTienPhaiNop;

    @DecimalMin(value = "0.0", inclusive = true, message = "Số tiền đã nộp không được âm")
    private BigDecimal soTienDaNop;

    private PaymentStatus trangThai;

    @Size(max = 100, message = "Tên người nộp tối đa 100 ký tự")
    private String nguoiNop;
}
