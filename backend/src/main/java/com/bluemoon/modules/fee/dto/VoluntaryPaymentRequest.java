package com.bluemoon.modules.fee.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class VoluntaryPaymentRequest {

    @NotNull(message = "Vui lòng chọn quỹ đóng góp")
    private Long khoanThuId;

    @NotNull(message = "Vui lòng chọn căn hộ")
    private Long canHoId;

    @NotNull(message = "Vui lòng nhập số tiền đóng góp")
    @DecimalMin(value = "1.0", message = "Số tiền đóng góp phải lớn hơn 0")
    private BigDecimal soTienDaNop;

    @NotBlank(message = "Vui lòng nhập tên người nộp")
    @Size(max = 100, message = "Tên người nộp tối đa 100 ký tự")
    private String nguoiNop;
}
