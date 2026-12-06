package com.bluemoon.modules.statistics.dto;

import com.bluemoon.common.enums.ApartmentType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContributionReportResponse {
    private int nam;
    private List<ContributionFundResponse> funds;
    private List<HouseholdContributionResponse> households;
    private BigDecimal tongCong;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ContributionFundResponse {
        private Long khoanThuId;
        private String tenKhoanThu;
        private String thangNam;
        private LocalDate hanNop;
        private BigDecimal tongTienQuyenGop;
        private long soHoDaDong;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class HouseholdContributionResponse {
        private Long canHoId;
        private String maPhong;
        private Integer tang;
        private ApartmentType loaiCanHo;
        private String tenChuHo;
        private Map<Long, BigDecimal> contributions;
        private BigDecimal tongDongGop;
    }
}
