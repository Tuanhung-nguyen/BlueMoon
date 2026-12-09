package com.bluemoon.modules.resident.dto;

import com.bluemoon.common.enums.ApartmentStatus;
import com.bluemoon.common.enums.ApartmentType;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class ApartmentRequest {

    @NotBlank(message = "Mã phòng không được để trống")
    @Size(max = 20, message = "Mã phòng tối đa 20 ký tự")
    private String maPhong;

    @NotNull(message = "Tầng không được để trống")
    @Min(value = 1, message = "Tầng phải từ 1 đến 30")
    @Max(value = 30, message = "Tầng phải từ 1 đến 30")
    private Integer tang;

    @NotNull(message = "Diện tích không được để trống")
    @DecimalMin(value = "1.0", message = "Diện tích phải lớn hơn 0")
    private BigDecimal dienTich;

    @NotNull(message = "Loại căn hộ không được để trống")
    private ApartmentType loaiCanHo;

    private ApartmentStatus trangThai;
}
