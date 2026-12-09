package com.bluemoon.modules.resident.dto;

import com.bluemoon.common.enums.ResidentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResidentResponse {
    private Long id;
    private Long canHoId;
    private String maPhong;
    private String hoTen;
    private LocalDate ngaySinh;
    private String gioiTinh;
    private String cccd;
    private String soDienThoai;
    private String quanHeChuHo;
    private ResidentStatus trangThaiCuTru;
}
