package com.bluemoon.modules.statistics.dto;

import com.bluemoon.common.enums.ApartmentType;
import com.bluemoon.common.enums.FeeGroup;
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
public class UnpaidApartmentResponse {
    private Long canHoId;
    private String maPhong;
    private Integer tang;
    private ApartmentType loaiCanHo;
    private String tenChuHo;
    private String soDienThoai;
    private long soKhoanChuaNop;
    private BigDecimal tongPhaiNop;
    private BigDecimal tongDaNop;
    private BigDecimal tongConNo;
    private List<UnpaidFeeDetailResponse> chiTietKhoanNo;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UnpaidFeeDetailResponse {
        private Long nopTienId;
        private Long khoanThuId;
        private String tenKhoanThu;
        private FeeGroup nhomPhi;
        private String tenNhomPhi;
        private LocalDate hanNop;
        private BigDecimal soTienPhaiNop;
        private BigDecimal soTienDaNop;
        private BigDecimal conNo;
    }
}
