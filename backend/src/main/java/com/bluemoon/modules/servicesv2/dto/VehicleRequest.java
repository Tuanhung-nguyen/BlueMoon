package com.bluemoon.modules.servicesv2.dto;

import com.bluemoon.common.enums.VehicleStatus;
import com.bluemoon.common.enums.VehicleType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;

@Data
public class VehicleRequest {

    private Long canHoId;

    private String maPhong;

    @NotBlank(message = "Biển số xe không được để trống")
    @Size(max = 20, message = "Biển số xe tối đa 20 ký tự")
    private String bienSo;

    @NotNull(message = "Loại xe không được để trống")
    private VehicleType loaiXe;

    @Size(max = 100, message = "Tên xe tối đa 100 ký tự")
    private String tenXe;

    private LocalDate ngayDangKy;

    private VehicleStatus trangThai;
}
