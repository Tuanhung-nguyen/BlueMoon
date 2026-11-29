package com.bluemoon.modules.resident.dto;

import com.bluemoon.common.enums.MovementType;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class MovementRequest {

    @NotNull(message = "Loại biến động không được để trống")
    private MovementType loaiBienDong;

    @NotNull(message = "Ngày bắt đầu không được để trống")
    private LocalDate ngayBatDau;

    private LocalDate ngayKetThuc;

    private String ghiChu;
}
