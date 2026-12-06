package com.bluemoon.modules.statistics.controller;

import com.bluemoon.common.ApiResponse;
import com.bluemoon.modules.statistics.dto.*;
import com.bluemoon.modules.statistics.service.StatisticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class StatisticsController {

    private final StatisticsService statisticsService;

    @GetMapping("/dashboard/summary")
    public ResponseEntity<ApiResponse<DashboardSummaryResponse>> getDashboardSummary(
            @RequestParam(required = false) String thangNam) {
        return ResponseEntity.ok(ApiResponse.success(statisticsService.getDashboardSummary(thangNam)));
    }

    @GetMapping("/statistics/periods")
    public ResponseEntity<ApiResponse<StatisticsPeriodsResponse>> getAvailablePeriods() {
        return ResponseEntity.ok(ApiResponse.success(statisticsService.getAvailablePeriods()));
    }

    @GetMapping("/statistics/revenue-by-group")
    public ResponseEntity<ApiResponse<List<RevenueByGroupResponse>>> getRevenueByGroup(
            @RequestParam(required = false) String thangNam) {
        return ResponseEntity.ok(ApiResponse.success(statisticsService.getRevenueByGroup(thangNam)));
    }

    @GetMapping("/statistics/contributions")
    public ResponseEntity<ApiResponse<ContributionReportResponse>> getContributions(
            @RequestParam(required = false) Integer nam) {
        return ResponseEntity.ok(ApiResponse.success(statisticsService.getContributionsByYear(nam)));
    }

    @GetMapping("/statistics/unpaid-apartments")
    public ResponseEntity<ApiResponse<List<UnpaidApartmentResponse>>> getUnpaidApartments(
            @RequestParam(required = false) String thangNam) {
        return ResponseEntity.ok(ApiResponse.success(statisticsService.getUnpaidApartments(thangNam)));
    }
}
