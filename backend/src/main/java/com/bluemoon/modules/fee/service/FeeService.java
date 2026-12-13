package com.bluemoon.modules.fee.service;

import com.bluemoon.common.enums.ApartmentStatus;
import com.bluemoon.common.enums.FeeCategory;
import com.bluemoon.common.enums.FeeGroup;
import com.bluemoon.common.enums.PaymentStatus;
import com.bluemoon.entity.CanHo;
import com.bluemoon.entity.KhoanThu;
import com.bluemoon.entity.NopTien;
import com.bluemoon.modules.fee.dto.FeeRequest;
import com.bluemoon.modules.fee.dto.FeeResponse;
import com.bluemoon.repository.CanHoRepository;
import com.bluemoon.repository.KhoanThuRepository;
import com.bluemoon.repository.NopTienRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class FeeService {

    private static final Set<FeeGroup> V1_FEE_GROUPS = EnumSet.of(
            FeeGroup.DICH_VU,
            FeeGroup.QUAN_LY,
            FeeGroup.DONG_GOP
    );

    private final KhoanThuRepository khoanThuRepository;
    private final NopTienRepository nopTienRepository;
    private final CanHoRepository canHoRepository;

    @Transactional(readOnly = true)
    public List<FeeResponse> getFees(String thangNam, FeeCategory loaiKhoanThu, FeeGroup nhomPhi) {
        String normalizedThangNam = thangNam != null ? thangNam.trim() : null;
        return khoanThuRepository.searchFees(normalizedThangNam, loaiKhoanThu, nhomPhi)
                .stream()
                .map(this::toFeeResponse)
                .toList();
    }

    @Transactional
    public FeeResponse createFee(FeeRequest request) {
        if (!V1_FEE_GROUPS.contains(request.getNhomPhi())) {
            throw new IllegalArgumentException(
                    "Nhóm phí v2.0 (" + request.getNhomPhi() + ") phải tạo qua chức năng riêng (Phí gửi xe hoặc Thu hộ Điện/Nước/Internet)"
            );
        }
        BigDecimal normalizedDonGia = normalizeAndValidateDonGia(request);
        String normalizedThangNam = request.getThangNam().trim();
        String resolvedName = resolveFeeName(request.getNhomPhi(), normalizedThangNam, request.getTenKhoanThu());

        KhoanThu khoanThu = KhoanThu.builder()
                .tenKhoanThu(resolvedName)
                .loaiKhoanThu(request.getLoaiKhoanThu())
                .nhomPhi(request.getNhomPhi())
                .donGia(normalizedDonGia)
                .thangNam(normalizedThangNam)
                .hanNop(request.getHanNop())
                .build();

        KhoanThu saved = khoanThuRepository.save(khoanThu);

        // Khoản thu tự nguyện không tự sinh công nợ cho tất cả căn hộ; chỉ ghi nhận khi có hộ đến đóng góp
        if (saved.getLoaiKhoanThu() == FeeCategory.TU_NGUYEN) {
            return FeeResponse.fromEntity(saved, 0, 0, BigDecimal.ZERO);
        }

        List<CanHo> occupiedApartments = canHoRepository.findByTrangThai(ApartmentStatus.DANG_O);
        List<NopTien> generatedPayments = occupiedApartments.stream()
                .map(canHo -> NopTien.builder()
                        .khoanThu(saved)
                        .canHo(canHo)
                        .soTienPhaiNop(computeRequiredAmount(saved.getLoaiKhoanThu(), saved.getDonGia(), canHo))
                        .soTienDaNop(BigDecimal.ZERO)
                        .trangThai(PaymentStatus.CHUA_NOP)
                        .build())
                .toList();

        if (!generatedPayments.isEmpty()) {
            nopTienRepository.saveAll(generatedPayments);
        }

        return FeeResponse.fromEntity(saved, generatedPayments.size(), 0, BigDecimal.ZERO);
    }

    @Transactional
    public FeeResponse updateFee(Long id, FeeRequest request) {
        KhoanThu khoanThu = khoanThuRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy khoản thu"));

        if (!V1_FEE_GROUPS.contains(request.getNhomPhi()) && request.getNhomPhi() != khoanThu.getNhomPhi()) {
            throw new IllegalArgumentException(
                    "Không thể chuyển sang nhóm phí v2.0 (" + request.getNhomPhi() + ") qua /api/fees"
            );
        }

        BigDecimal normalizedDonGia = normalizeAndValidateDonGia(request);
        boolean hasPaid = nopTienRepository.existsByKhoanThuIdAndTrangThai(id, PaymentStatus.DA_NOP);

        boolean pricingOrTypeChanged = khoanThu.getLoaiKhoanThu() != request.getLoaiKhoanThu()
                || khoanThu.getNhomPhi() != request.getNhomPhi()
                || khoanThu.getDonGia().compareTo(normalizedDonGia) != 0;

        if (hasPaid && pricingOrTypeChanged) {
            throw new IllegalArgumentException("Không thể thay đổi loại khoản thu, nhóm phí hoặc đơn giá khi đã có hộ nộp tiền");
        }

        String normalizedThangNam = request.getThangNam().trim();
        String resolvedName = resolveFeeName(request.getNhomPhi(), normalizedThangNam, request.getTenKhoanThu());

        khoanThu.setTenKhoanThu(resolvedName);
        khoanThu.setLoaiKhoanThu(request.getLoaiKhoanThu());
        khoanThu.setNhomPhi(request.getNhomPhi());
        khoanThu.setDonGia(normalizedDonGia);
        khoanThu.setThangNam(normalizedThangNam);
        khoanThu.setHanNop(request.getHanNop());

        KhoanThu updated = khoanThuRepository.save(khoanThu);

        if (!hasPaid && pricingOrTypeChanged
                && (updated.getNhomPhi() == FeeGroup.DICH_VU
                || updated.getNhomPhi() == FeeGroup.QUAN_LY
                || updated.getNhomPhi() == FeeGroup.DONG_GOP)) {
            List<NopTien> payments = nopTienRepository.findByKhoanThuId(id);
            for (NopTien payment : payments) {
                payment.setSoTienPhaiNop(
                        computeRequiredAmount(updated.getLoaiKhoanThu(), updated.getDonGia(), payment.getCanHo())
                );
            }
            nopTienRepository.saveAll(payments);
        }

        return toFeeResponse(updated);
    }

    @Transactional
    public void deleteFee(Long id) {
        KhoanThu khoanThu = khoanThuRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy khoản thu"));

        if (nopTienRepository.existsByKhoanThuIdAndTrangThai(id, PaymentStatus.DA_NOP)) {
            throw new IllegalArgumentException("Không thể xóa khoản thu đã có hộ nộp tiền");
        }

        List<NopTien> payments = nopTienRepository.findByKhoanThuId(id);
        if (!payments.isEmpty()) {
            nopTienRepository.deleteAll(payments);
        }
        khoanThuRepository.delete(khoanThu);
    }

    private FeeResponse toFeeResponse(KhoanThu khoanThu) {
        long totalCount = nopTienRepository.countByKhoanThuId(khoanThu.getId());
        long paidCount = nopTienRepository.countByKhoanThuIdAndTrangThai(khoanThu.getId(), PaymentStatus.DA_NOP);
        BigDecimal totalCollected = nopTienRepository.sumPaidAmountByKhoanThuId(khoanThu.getId(), PaymentStatus.DA_NOP);
        return FeeResponse.fromEntity(khoanThu, totalCount, paidCount, totalCollected);
    }

    private BigDecimal normalizeAndValidateDonGia(FeeRequest request) {
        if (request.getNhomPhi() == FeeGroup.DONG_GOP && request.getLoaiKhoanThu() != FeeCategory.TU_NGUYEN) {
            throw new IllegalArgumentException("Nhóm phí Đóng góp (DONG_GOP) phải có loại khoản thu Tự nguyện (TU_NGUYEN)");
        }
        if (request.getNhomPhi() != FeeGroup.DONG_GOP && request.getLoaiKhoanThu() != FeeCategory.BAT_BUOC) {
            throw new IllegalArgumentException("Nhóm phí này phải có loại khoản thu Bắt buộc (BAT_BUOC)");
        }

        if (request.getLoaiKhoanThu() == FeeCategory.TU_NGUYEN) {
            return BigDecimal.ZERO;
        }

        BigDecimal donGia = request.getDonGia() != null ? request.getDonGia() : BigDecimal.ZERO;
        if ((request.getNhomPhi() == FeeGroup.DICH_VU || request.getNhomPhi() == FeeGroup.QUAN_LY)
                && donGia.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Đơn giá cho khoản thu bắt buộc phải lớn hơn 0");
        }
        if (donGia.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Đơn giá không được âm");
        }
        return donGia.setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal computeRequiredAmount(FeeCategory loaiKhoanThu, BigDecimal donGia, CanHo canHo) {
        if (loaiKhoanThu == FeeCategory.TU_NGUYEN) {
            return BigDecimal.ZERO;
        }
        return canHo.getDienTich().multiply(donGia).setScale(2, RoundingMode.HALF_UP);
    }

    private String resolveFeeName(FeeGroup nhomPhi, String thangNam, String customName) {
        if (customName != null && !customName.isBlank()) {
            return customName.trim();
        }
        if (nhomPhi == FeeGroup.DONG_GOP) {
            throw new IllegalArgumentException("Tên quỹ đóng góp tự nguyện không được để trống");
        }
        String[] parts = thangNam.split("-");
        String displayPeriod = parts.length == 2 ? parts[1] + "/" + parts[0] : thangNam;
        if (nhomPhi == FeeGroup.DICH_VU) {
            return "Phí dịch vụ chung cư tháng " + displayPeriod;
        }
        if (nhomPhi == FeeGroup.QUAN_LY) {
            return "Phí quản lý chung cư tháng " + displayPeriod;
        }
        if (nhomPhi == FeeGroup.GUI_XE) {
            return "Phí gửi xe tháng " + displayPeriod;
        }
        if (nhomPhi == FeeGroup.DIEN) {
            return "Thu hộ tiền điện tháng " + displayPeriod;
        }
        if (nhomPhi == FeeGroup.NUOC) {
            return "Thu hộ tiền nước tháng " + displayPeriod;
        }
        if (nhomPhi == FeeGroup.INTERNET) {
            return "Thu hộ tiền Internet tháng " + displayPeriod;
        }
        return nhomPhi.name() + " tháng " + displayPeriod;
    }
}
