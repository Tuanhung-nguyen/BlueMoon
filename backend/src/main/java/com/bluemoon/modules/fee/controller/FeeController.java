package com.bluemoon.modules.fee.controller;

import com.bluemoon.common.ApiResponse;
import com.bluemoon.common.enums.FeeCategory;
import com.bluemoon.common.enums.FeeGroup;
import com.bluemoon.modules.fee.dto.FeeRequest;
import com.bluemoon.modules.fee.dto.FeeResponse;
import com.bluemoon.modules.fee.service.FeeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/fees")
@RequiredArgsConstructor
public class FeeController {

    private final FeeService feeService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<FeeResponse>>> getFees(
            @RequestParam(required = false) String thangNam,
            @RequestParam(required = false) FeeCategory loaiKhoanThu,
            @RequestParam(required = false) FeeGroup nhomPhi
    ) {
        return ResponseEntity.ok(ApiResponse.success(feeService.getFees(thangNam, loaiKhoanThu, nhomPhi)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<FeeResponse>> createFee(@Valid @RequestBody FeeRequest request) {
        FeeResponse created = feeService.createFee(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo khoản thu và sinh công nợ thành công", created));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<FeeResponse>> updateFee(
            @PathVariable Long id,
            @Valid @RequestBody FeeRequest request
    ) {
        FeeResponse updated = feeService.updateFee(id, request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật khoản thu thành công", updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteFee(@PathVariable Long id) {
        feeService.deleteFee(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa khoản thu thành công", null));
    }
}
