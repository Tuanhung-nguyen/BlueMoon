package com.bluemoon.modules.servicesv2.controller;

import com.bluemoon.common.ApiResponse;
import com.bluemoon.common.enums.VehicleStatus;
import com.bluemoon.common.enums.VehicleType;
import com.bluemoon.modules.servicesv2.dto.ApartmentOptionResponse;
import com.bluemoon.modules.servicesv2.dto.ParkingFeeGenerateRequest;
import com.bluemoon.modules.servicesv2.dto.ParkingFeeGenerateResponse;
import com.bluemoon.modules.servicesv2.dto.VehicleRequest;
import com.bluemoon.modules.servicesv2.dto.VehicleResponse;
import com.bluemoon.modules.servicesv2.service.VehicleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/vehicles")
@RequiredArgsConstructor
public class VehicleController {

    private final VehicleService vehicleService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<VehicleResponse>>> getVehicles(
            @RequestParam(required = false) String maPhong,
            @RequestParam(required = false) VehicleType loaiXe,
            @RequestParam(required = false) VehicleStatus trangThai
    ) {
        return ResponseEntity.ok(ApiResponse.success(vehicleService.getVehicles(maPhong, loaiXe, trangThai)));
    }

    @GetMapping("/apartments")
    public ResponseEntity<ApiResponse<List<ApartmentOptionResponse>>> getApartments() {
        return ResponseEntity.ok(ApiResponse.success(vehicleService.getApartments()));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<VehicleResponse>> createVehicle(@Valid @RequestBody VehicleRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Thêm phương tiện thành công", vehicleService.createVehicle(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<VehicleResponse>> updateVehicle(
            @PathVariable Long id,
            @Valid @RequestBody VehicleRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật phương tiện thành công", vehicleService.updateVehicle(id, request)));
    }

    @PostMapping("/generate-fee")
    public ResponseEntity<ApiResponse<ParkingFeeGenerateResponse>> generateParkingFee(
            @Valid @RequestBody ParkingFeeGenerateRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success("Chốt phí gửi xe thành công", vehicleService.generateParkingFee(request)));
    }
}
