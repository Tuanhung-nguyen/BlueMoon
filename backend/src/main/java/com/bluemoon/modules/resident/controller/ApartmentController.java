package com.bluemoon.modules.resident.controller;

import com.bluemoon.common.ApiResponse;
import com.bluemoon.common.enums.ApartmentStatus;
import com.bluemoon.common.enums.ApartmentType;
import com.bluemoon.modules.resident.dto.ApartmentDetailResponse;
import com.bluemoon.modules.resident.dto.ApartmentRequest;
import com.bluemoon.modules.resident.dto.ApartmentResponse;
import com.bluemoon.modules.resident.service.ApartmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/apartments")
@RequiredArgsConstructor
public class ApartmentController {

    private final ApartmentService apartmentService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ApartmentResponse>>> getApartments(
            @RequestParam(required = false) Integer tang,
            @RequestParam(required = false) ApartmentType loaiCanHo,
            @RequestParam(required = false) ApartmentStatus trangThai,
            @RequestParam(required = false) String maPhong) {
        List<ApartmentResponse> data = apartmentService.getApartments(tang, loaiCanHo, trangThai, maPhong);
        return ResponseEntity.ok(ApiResponse.success(data));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ApartmentDetailResponse>> getApartmentDetail(@PathVariable Long id) {
        ApartmentDetailResponse data = apartmentService.getApartmentDetail(id);
        return ResponseEntity.ok(ApiResponse.success(data));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ApartmentResponse>> createApartment(
            @Valid @RequestBody ApartmentRequest request) {
        ApartmentResponse data = apartmentService.createApartment(request);
        return ResponseEntity.ok(ApiResponse.success("Thêm căn hộ thành công", data));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ApartmentResponse>> updateApartment(
            @PathVariable Long id,
            @Valid @RequestBody ApartmentRequest request) {
        ApartmentResponse data = apartmentService.updateApartment(id, request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật căn hộ thành công", data));
    }
}
