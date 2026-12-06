package com.bluemoon.modules.servicesv2.dto;

import com.bluemoon.common.enums.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ParkingFeeGenerateResponse {
    private Long khoanThuId;
    private String tenKhoanThu;
    private String thangNam;
    private LocalDate hanNop;
    private int soCanHoDuocTinhPhi;
    private BigDecimal tongTienPhatSinh;
    private List<ApartmentParkingFeeItem> chiTiet;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ApartmentParkingFeeItem {
        private Long canHoId;
        private String maPhong;
        private long soXeMay;
        private long soOTo;
        private BigDecimal soTienPhaiNop;
        private PaymentStatus trangThai;
    }
}
