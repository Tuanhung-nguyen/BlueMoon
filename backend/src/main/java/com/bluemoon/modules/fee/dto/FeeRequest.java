package com.bluemoon.modules.fee.dto;

import com.bluemoon.common.enums.FeeCategory;
import com.bluemoon.common.enums.FeeGroup;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class FeeRequest {

    @NotBlank(message = "Tên khoản thu không được để trống")
    @Size(max = 200, message = "Tên khoản thu tối đa 200 ký tự")
    private String tenKhoanThu;

    @NotNull(message = "Loại khoản thu không được để trống")
    private FeeCategory loaiKhoanThu;

    @NotNull(message = "Nhóm phí không được để trống")
    private FeeGroup nhomPhi;

    @DecimalMin(value = "0.0", inclusive = true, message = "Đơn giá không được âm")
    private BigDecimal donGia;

    @NotBlank(message = "Tháng năm không được để trống")
    @Pattern(regexp = "^\\d{4}-\\d{2}$", message = "Tháng năm phải có định dạng YYYY-MM")
    private String thangNam;

    private LocalDate hanNop;
}
