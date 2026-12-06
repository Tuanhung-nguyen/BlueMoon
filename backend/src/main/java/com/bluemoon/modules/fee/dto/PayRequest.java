package com.bluemoon.modules.fee.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PayRequest {

    @NotNull(message = "Số tiền nộp không được để trống")
    @DecimalMin(value = "0.01", message = "Số tiền nộp phải lớn hơn 0")
    private BigDecimal soTienDaNop;

    @NotBlank(message = "Tên người nộp không được để trống")
    @Size(max = 100, message = "Tên người nộp tối đa 100 ký tự")
    private String nguoiNop;
}
