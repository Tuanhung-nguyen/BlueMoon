package com.bluemoon.modules.servicesv2.service;

import com.bluemoon.common.enums.FeeCategory;
import com.bluemoon.common.enums.FeeGroup;
import com.bluemoon.common.enums.PaymentStatus;
import com.bluemoon.entity.CanHo;
import com.bluemoon.entity.KhoanThu;
import com.bluemoon.entity.NopTien;
import com.bluemoon.modules.servicesv2.dto.UtilityBillResponse;
import com.bluemoon.modules.servicesv2.dto.UtilityImportItemRequest;
import com.bluemoon.modules.servicesv2.dto.UtilityImportRequest;
import com.bluemoon.modules.servicesv2.dto.UtilityImportResponse;
import com.bluemoon.repository.CanHoRepository;
import com.bluemoon.repository.KhoanThuRepository;
import com.bluemoon.repository.NopTienRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class UtilityService {

    private static final List<FeeGroup> UTILITY_GROUPS = List.of(
            FeeGroup.DIEN, FeeGroup.NUOC, FeeGroup.INTERNET
    );

    private final KhoanThuRepository khoanThuRepository;
    private final CanHoRepository canHoRepository;
    private final NopTienRepository nopTienRepository;

    @Transactional
    public UtilityImportResponse importUtilities(UtilityImportRequest request) {
        FeeGroup nhomPhi = request.getNhomPhi();
        validateUtilityGroup(nhomPhi);

        String thangNam = request.getThangNam().trim();
        LocalDate hanNop = request.getHanNop() != null
                ? request.getHanNop()
                : YearMonth.parse(thangNam).atEndOfMonth();

        KhoanThu khoanThu = khoanThuRepository.findFirstByNhomPhiAndThangNam(nhomPhi, thangNam)
                .orElseGet(() -> KhoanThu.builder()
                        .tenKhoanThu(buildDefaultFeeName(nhomPhi, thangNam))
                        .loaiKhoanThu(FeeCategory.BAT_BUOC)
                        .nhomPhi(nhomPhi)
                        .donGia(BigDecimal.ZERO)
                        .thangNam(thangNam)
                        .hanNop(hanNop)
                        .build());

        if (request.getHanNop() != null) {
            khoanThu.setHanNop(hanNop);
        }
        final KhoanThu savedKhoanThu = khoanThuRepository.save(khoanThu);

        List<UtilityBillResponse> savedBills = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        for (UtilityImportItemRequest item : request.getItems()) {
            String maPhong = item.getMaPhong().trim();
            CanHo canHo = canHoRepository.findByMaPhong(maPhong)
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy căn hộ mã: " + maPhong));

            NopTien nopTien = nopTienRepository.findByKhoanThuIdAndCanHoId(savedKhoanThu.getId(), canHo.getId())
                    .orElseGet(() -> NopTien.builder()
                            .khoanThu(savedKhoanThu)
                            .canHo(canHo)
                            .soTienPhaiNop(item.getSoTien())
                            .soTienDaNop(BigDecimal.ZERO)
                            .trangThai(PaymentStatus.CHUA_NOP)
                            .build());

            if (nopTien.getId() != null && nopTien.getTrangThai() == PaymentStatus.CHUA_NOP) {
                nopTien.setSoTienPhaiNop(item.getSoTien());
            }
            nopTien = nopTienRepository.save(nopTien);

            totalAmount = totalAmount.add(nopTien.getSoTienPhaiNop());
            savedBills.add(toResponse(nopTien));
        }

        return UtilityImportResponse.builder()
                .khoanThuId(savedKhoanThu.getId())
                .tenKhoanThu(savedKhoanThu.getTenKhoanThu())
                .nhomPhi(savedKhoanThu.getNhomPhi())
                .thangNam(savedKhoanThu.getThangNam())
                .soHoDaCapNhat(savedBills.size())
                .tongTien(totalAmount)
                .danhSach(savedBills)
                .build();
    }

    @Transactional(readOnly = true)
    public List<UtilityBillResponse> getUtilities(String thangNam, FeeGroup nhomPhi) {
        List<FeeGroup> groups;
        if (nhomPhi != null) {
            validateUtilityGroup(nhomPhi);
            groups = List.of(nhomPhi);
        } else {
            groups = UTILITY_GROUPS;
        }

        return nopTienRepository.findUtilitiesByThangNamAndNhomPhiIn(thangNam.trim(), groups).stream()
                .map(this::toResponse)
                .toList();
    }

    private void validateUtilityGroup(FeeGroup nhomPhi) {
        if (!UTILITY_GROUPS.contains(nhomPhi)) {
            throw new IllegalArgumentException("Nhóm phí thu hộ chỉ hỗ trợ: DIEN, NUOC, INTERNET");
        }
    }

    private String buildDefaultFeeName(FeeGroup nhomPhi, String thangNam) {
        String displayPeriod = formatMonthYear(thangNam);
        if (nhomPhi == FeeGroup.DIEN) {
            return "Thu hộ tiền điện tháng " + displayPeriod;
        }
        if (nhomPhi == FeeGroup.NUOC) {
            return "Thu hộ tiền nước tháng " + displayPeriod;
        }
        if (nhomPhi == FeeGroup.INTERNET) {
            return "Thu hộ tiền Internet tháng " + displayPeriod;
        }
        return "Thu hộ " + nhomPhi.name() + " tháng " + displayPeriod;
    }

    private String formatMonthYear(String thangNam) {
        String[] parts = thangNam.split("-");
        return parts.length == 2 ? parts[1] + "/" + parts[0] : thangNam;
    }

    private UtilityBillResponse toResponse(NopTien nopTien) {
        KhoanThu khoanThu = nopTien.getKhoanThu();
        CanHo canHo = nopTien.getCanHo();
        return UtilityBillResponse.builder()
                .id(nopTien.getId())
                .khoanThuId(khoanThu.getId())
                .tenKhoanThu(khoanThu.getTenKhoanThu())
                .nhomPhi(khoanThu.getNhomPhi())
                .thangNam(khoanThu.getThangNam())
                .hanNop(khoanThu.getHanNop())
                .canHoId(canHo.getId())
                .maPhong(canHo.getMaPhong())
                .soTienPhaiNop(nopTien.getSoTienPhaiNop())
                .soTienDaNop(nopTien.getSoTienDaNop())
                .trangThai(nopTien.getTrangThai())
                .ngayNop(nopTien.getNgayNop())
                .nguoiNop(nopTien.getNguoiNop())
                .build();
    }
}
