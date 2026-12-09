package com.bluemoon.modules.servicesv2.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class UtilityImportItemRequest {

    @NotBlank(message = "Mã phòng không được để trống")
    private String maPhong;

    @NotNull(message = "Số tiền không được để trống")
    @DecimalMin(value = "0.0", message = "Số tiền phải >= 0")
    private BigDecimal soTien;
}
