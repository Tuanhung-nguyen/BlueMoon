package com.bluemoon.modules.fee.controller;

import com.bluemoon.common.ApiResponse;
import com.bluemoon.common.enums.FeeGroup;
import com.bluemoon.common.enums.PaymentStatus;
import com.bluemoon.modules.fee.dto.PayRequest;
import com.bluemoon.modules.fee.dto.PaymentResponse;
import com.bluemoon.modules.fee.dto.VoluntaryPaymentRequest;
import com.bluemoon.modules.fee.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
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
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<PaymentResponse>>> getPayments(
            @RequestParam(required = false) String thangNam,
            @RequestParam(required = false) Long khoanThuId,
            @RequestParam(required = false) FeeGroup nhomPhi,
            @RequestParam(required = false) String maPhong,
            @RequestParam(required = false) PaymentStatus trangThai
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                paymentService.getPayments(thangNam, khoanThuId, nhomPhi, maPhong, trangThai)
        ));
    }

    @PutMapping("/{id}/pay")
    public ResponseEntity<ApiResponse<PaymentResponse>> pay(
            @PathVariable Long id,
            @Valid @RequestBody PayRequest request
    ) {
        PaymentResponse updated = paymentService.pay(id, request);
        return ResponseEntity.ok(ApiResponse.success("Xác nhận thu tiền thành công", updated));
    }

    @PostMapping("/voluntary")
    public ResponseEntity<ApiResponse<PaymentResponse>> recordVoluntary(
            @Valid @RequestBody VoluntaryPaymentRequest request
    ) {
        PaymentResponse saved = paymentService.recordVoluntaryPayment(request);
        return ResponseEntity.ok(ApiResponse.success("Ghi nhận đóng góp tự nguyện thành công", saved));
    }
}
