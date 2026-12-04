package com.bluemoon.modules.servicesv2.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

import java.time.LocalDate;

@Data
public class ParkingFeeGenerateRequest {

    @NotBlank(message = "Tháng/năm không được để trống")
    @Pattern(regexp = "^\\d{4}-\\d{2}$", message = "thangNam phải đúng định dạng YYYY-MM (ví dụ: 2026-11)")
    private String thangNam;

    private LocalDate hanNop;
}
