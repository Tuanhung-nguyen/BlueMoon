package com.bluemoon.modules.resident.controller;

import com.bluemoon.common.ApiResponse;
import com.bluemoon.common.enums.MovementType;
import com.bluemoon.common.enums.ResidentStatus;
import com.bluemoon.modules.resident.dto.MovementRequest;
import com.bluemoon.modules.resident.dto.MovementResponse;
import com.bluemoon.modules.resident.dto.ResidentRequest;
import com.bluemoon.modules.resident.dto.ResidentResponse;
import com.bluemoon.modules.resident.service.ResidentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/residents")
@RequiredArgsConstructor
public class ResidentController {

    private final ResidentService residentService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ResidentResponse>>> getResidents(
            @RequestParam(required = false) String hoTen,
            @RequestParam(required = false) String cccd,
            @RequestParam(required = false) String maPhong,
            @RequestParam(required = false) ResidentStatus trangThaiCuTru) {
        List<ResidentResponse> data = residentService.getResidents(hoTen, cccd, maPhong, trangThaiCuTru);
        return ResponseEntity.ok(ApiResponse.success(data));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ResidentResponse>> createResident(
            @Valid @RequestBody ResidentRequest request) {
        ResidentResponse data = residentService.createResident(request);
        return ResponseEntity.ok(ApiResponse.success("Thêm nhân khẩu thành công", data));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ResidentResponse>> updateResident(
            @PathVariable Long id,
            @Valid @RequestBody ResidentRequest request) {
        ResidentResponse data = residentService.updateResident(id, request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật nhân khẩu thành công", data));
    }

    @PostMapping("/{id}/movements")
    public ResponseEntity<ApiResponse<MovementResponse>> recordMovement(
            @PathVariable Long id,
            @Valid @RequestBody MovementRequest request) {
        MovementResponse data = residentService.recordMovement(id, request);
        return ResponseEntity.ok(ApiResponse.success("Khai báo biến động thành công", data));
    }

    @GetMapping("/movements")
    public ResponseEntity<ApiResponse<List<MovementResponse>>> getMovements(
            @RequestParam(required = false) MovementType loaiBienDong,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String keyword) {
        List<MovementResponse> data = residentService.getMovements(loaiBienDong, fromDate, toDate, keyword);
        return ResponseEntity.ok(ApiResponse.success(data));
    }
}
