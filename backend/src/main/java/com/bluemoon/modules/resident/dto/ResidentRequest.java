package com.bluemoon.modules.resident.dto;

import com.bluemoon.common.enums.ResidentStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;

@Data
public class ResidentRequest {

    @NotNull(message = "Căn hộ không được để trống")
    private Long canHoId;

    @NotBlank(message = "Họ tên không được để trống")
    @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
    private String hoTen;

    private LocalDate ngaySinh;

    @Size(max = 10, message = "Giới tính tối đa 10 ký tự")
    private String gioiTinh;

    @Size(max = 20, message = "CCCD tối đa 20 ký tự")
    private String cccd;

    @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
    private String soDienThoai;

    @NotBlank(message = "Quan hệ với chủ hộ không được để trống")
    @Size(max = 50, message = "Quan hệ với chủ hộ tối đa 50 ký tự")
    private String quanHeChuHo;

    private ResidentStatus trangThaiCuTru;
}
