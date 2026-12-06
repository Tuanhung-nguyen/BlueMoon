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
import java.util.List;

@Service
@RequiredArgsConstructor
public class FeeService {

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
        BigDecimal normalizedDonGia = normalizeAndValidateDonGia(request);

        KhoanThu khoanThu = KhoanThu.builder()
                .tenKhoanThu(request.getTenKhoanThu().trim())
                .loaiKhoanThu(request.getLoaiKhoanThu())
                .nhomPhi(request.getNhomPhi())
                .donGia(normalizedDonGia)
                .thangNam(request.getThangNam().trim())
                .hanNop(request.getHanNop())
                .build();

        KhoanThu saved = khoanThuRepository.save(khoanThu);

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

        return FeeResponse.fromEntity(saved, generatedPayments.size(), 0);
    }

    @Transactional
    public FeeResponse updateFee(Long id, FeeRequest request) {
        KhoanThu khoanThu = khoanThuRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy khoản thu"));

        BigDecimal normalizedDonGia = normalizeAndValidateDonGia(request);
        boolean hasPaid = nopTienRepository.existsByKhoanThuIdAndTrangThai(id, PaymentStatus.DA_NOP);

        boolean pricingOrTypeChanged = khoanThu.getLoaiKhoanThu() != request.getLoaiKhoanThu()
                || khoanThu.getNhomPhi() != request.getNhomPhi()
                || khoanThu.getDonGia().compareTo(normalizedDonGia) != 0;

        if (hasPaid && pricingOrTypeChanged) {
            throw new IllegalArgumentException("Không thể thay đổi loại khoản thu, nhóm phí hoặc đơn giá khi đã có hộ nộp tiền");
        }

        khoanThu.setTenKhoanThu(request.getTenKhoanThu().trim());
        khoanThu.setLoaiKhoanThu(request.getLoaiKhoanThu());
        khoanThu.setNhomPhi(request.getNhomPhi());
        khoanThu.setDonGia(normalizedDonGia);
        khoanThu.setThangNam(request.getThangNam().trim());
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
        return FeeResponse.fromEntity(khoanThu, totalCount, paidCount);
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
}
