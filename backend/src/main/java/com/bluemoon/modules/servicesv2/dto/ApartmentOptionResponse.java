package com.bluemoon.modules.servicesv2.dto;

import com.bluemoon.common.enums.ApartmentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApartmentOptionResponse {
    private Long id;
    private String maPhong;
    private Integer tang;
    private ApartmentStatus trangThai;
}
