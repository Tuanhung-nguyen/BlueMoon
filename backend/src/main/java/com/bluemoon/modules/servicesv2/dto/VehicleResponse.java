package com.bluemoon.modules.servicesv2.dto;

import com.bluemoon.common.enums.VehicleStatus;
import com.bluemoon.common.enums.VehicleType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VehicleResponse {
    private Long id;
    private Long canHoId;
    private String maPhong;
    private Integer tang;
    private String bienSo;
    private VehicleType loaiXe;
    private String tenXe;
    private LocalDate ngayDangKy;
    private VehicleStatus trangThai;
}
