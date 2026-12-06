package com.bluemoon.modules.servicesv2.controller;

import com.bluemoon.common.ApiResponse;
import com.bluemoon.common.enums.FeeGroup;
import com.bluemoon.modules.servicesv2.dto.UtilityBillResponse;
import com.bluemoon.modules.servicesv2.dto.UtilityImportRequest;
import com.bluemoon.modules.servicesv2.dto.UtilityImportResponse;
import com.bluemoon.modules.servicesv2.service.UtilityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/utilities")
@RequiredArgsConstructor
public class UtilityController {

    private final UtilityService utilityService;

    @PostMapping("/import")
    public ResponseEntity<ApiResponse<UtilityImportResponse>> importUtilities(
            @Valid @RequestBody UtilityImportRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success("Import bảng kê thu hộ thành công", utilityService.importUtilities(request)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<UtilityBillResponse>>> getUtilities(
            @RequestParam String thangNam,
            @RequestParam(required = false) FeeGroup nhomPhi
    ) {
        return ResponseEntity.ok(ApiResponse.success(utilityService.getUtilities(thangNam, nhomPhi)));
    }
}
