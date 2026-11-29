package com.bluemoon.modules.resident.dto;

import com.bluemoon.common.enums.ApartmentStatus;
import com.bluemoon.common.enums.ApartmentType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApartmentDetailResponse {
    private Long id;
    private String maPhong;
    private Integer tang;
    private BigDecimal dienTich;
    private ApartmentType loaiCanHo;
    private ApartmentStatus trangThai;
    private String chuHo;
    private int soNhanKhau;
    private List<ResidentResponse> danhSachNhanKhau;
}
