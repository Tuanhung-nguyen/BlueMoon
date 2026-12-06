package com.bluemoon.modules.servicesv2.dto;

import com.bluemoon.common.enums.FeeGroup;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
public class UtilityImportRequest {

    @NotNull(message = "Nhóm phí không được để trống")
    private FeeGroup nhomPhi;

    @NotBlank(message = "Tháng/năm không được để trống")
    @Pattern(regexp = "^\\d{4}-\\d{2}$", message = "thangNam phải đúng định dạng YYYY-MM (ví dụ: 2026-11)")
    private String thangNam;

    private LocalDate hanNop;

    @NotEmpty(message = "Danh sách bảng kê thu hộ không được rỗng")
    @Valid
    private List<UtilityImportItemRequest> items;
}
