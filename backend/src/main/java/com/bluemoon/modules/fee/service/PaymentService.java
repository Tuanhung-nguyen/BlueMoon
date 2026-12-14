package com.bluemoon.modules.fee.service;

import com.bluemoon.common.enums.FeeCategory;
import com.bluemoon.common.enums.FeeGroup;
import com.bluemoon.common.enums.PaymentStatus;
import com.bluemoon.entity.CanHo;
import com.bluemoon.entity.KhoanThu;
import com.bluemoon.entity.NopTien;
import com.bluemoon.modules.fee.dto.PayRequest;
import com.bluemoon.modules.fee.dto.PaymentResponse;
import com.bluemoon.modules.fee.dto.PaymentUpsertRequest;
import com.bluemoon.modules.fee.dto.VoluntaryPaymentRequest;
import com.bluemoon.repository.CanHoRepository;
import com.bluemoon.repository.KhoanThuRepository;
import com.bluemoon.repository.NopTienRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final NopTienRepository nopTienRepository;
    private final KhoanThuRepository khoanThuRepository;
    private final CanHoRepository canHoRepository;

    @Transactional(readOnly = true)
    public List<PaymentResponse> getPayments(
            String thangNam,
            Long khoanThuId,
            FeeGroup nhomPhi,
            String maPhong,
            PaymentStatus trangThai
    ) {
        String normalizedThangNam = thangNam != null ? thangNam.trim() : null;
        String normalizedMaPhong = maPhong != null ? maPhong.trim() : null;
        return nopTienRepository.searchPayments(normalizedThangNam, khoanThuId, nhomPhi, normalizedMaPhong, trangThai)
                .stream()
                .map(PaymentResponse::fromEntity)
                .toList();
    }

    @Transactional
    public PaymentResponse pay(Long id, PayRequest request) {
        NopTien nopTien = nopTienRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bản ghi công nợ"));

        if (nopTien.getTrangThai() == PaymentStatus.DA_NOP) {
            throw new IllegalArgumentException("Khoản thu này đã được xác nhận nộp trước đó");
        }

        if (nopTien.getKhoanThu().getLoaiKhoanThu() == FeeCategory.BAT_BUOC) {
            BigDecimal required = nopTien.getSoTienPhaiNop().setScale(2, RoundingMode.HALF_UP);
            if (request.getSoTienDaNop() != null
                    && request.getSoTienDaNop().setScale(2, RoundingMode.HALF_UP).compareTo(required) != 0) {
                throw new IllegalArgumentException("Khoản thu bắt buộc phải nộp đúng bằng số tiền phải nộp");
            }
            nopTien.setSoTienDaNop(required);
        } else {
            nopTien.setSoTienDaNop(request.getSoTienDaNop().setScale(2, RoundingMode.HALF_UP));
        }
        nopTien.setNguoiNop(request.getNguoiNop().trim());
        nopTien.setNgayNop(LocalDateTime.now());
        nopTien.setTrangThai(PaymentStatus.DA_NOP);

        NopTien saved = nopTienRepository.save(nopTien);
        return PaymentResponse.fromEntity(saved);
    }

    @Transactional
    public PaymentResponse recordVoluntaryPayment(VoluntaryPaymentRequest request) {
        KhoanThu khoanThu = khoanThuRepository.findById(request.getKhoanThuId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy quỹ đóng góp"));

        if (khoanThu.getLoaiKhoanThu() != FeeCategory.TU_NGUYEN) {
            throw new IllegalArgumentException("Chức năng này chỉ áp dụng cho quỹ đóng góp tự nguyện");
        }

        CanHo canHo = canHoRepository.findById(request.getCanHoId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy căn hộ"));

        BigDecimal addedAmount = request.getSoTienDaNop().setScale(2, RoundingMode.HALF_UP);

        NopTien nopTien = nopTienRepository.findByKhoanThuIdAndCanHoId(khoanThu.getId(), canHo.getId())
                .orElseGet(() -> NopTien.builder()
                        .khoanThu(khoanThu)
                        .canHo(canHo)
                        .soTienPhaiNop(BigDecimal.ZERO)
                        .soTienDaNop(BigDecimal.ZERO)
                        .trangThai(PaymentStatus.DA_NOP)
                        .build());

        BigDecimal currentPaid = nopTien.getSoTienDaNop() != null ? nopTien.getSoTienDaNop() : BigDecimal.ZERO;
        nopTien.setSoTienPhaiNop(BigDecimal.ZERO);
        nopTien.setSoTienDaNop(currentPaid.add(addedAmount));
        nopTien.setTrangThai(PaymentStatus.DA_NOP);
        nopTien.setNguoiNop(request.getNguoiNop().trim());
        nopTien.setNgayNop(LocalDateTime.now());

        NopTien saved = nopTienRepository.save(nopTien);
        return PaymentResponse.fromEntity(saved);
    }

    @Transactional
    public PaymentResponse updateVoluntaryPayment(Long id, PayRequest request) {
        NopTien nopTien = nopTienRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bản ghi đóng góp"));

        if (nopTien.getKhoanThu().getLoaiKhoanThu() != FeeCategory.TU_NGUYEN) {
            throw new IllegalArgumentException("Chỉ hỗ trợ chỉnh sửa bản ghi đóng góp tự nguyện");
        }

        nopTien.setSoTienPhaiNop(BigDecimal.ZERO);
        nopTien.setSoTienDaNop(request.getSoTienDaNop().setScale(2, RoundingMode.HALF_UP));
        nopTien.setNguoiNop(request.getNguoiNop().trim());
        nopTien.setNgayNop(LocalDateTime.now());
        nopTien.setTrangThai(PaymentStatus.DA_NOP);

        NopTien saved = nopTienRepository.save(nopTien);
        return PaymentResponse.fromEntity(saved);
    }

    @Transactional
    public PaymentResponse createPayment(PaymentUpsertRequest request) {
        if (request.getKhoanThuId() == null) {
            throw new IllegalArgumentException("Vui lòng chọn khoản thu");
        }
        if (request.getCanHoId() == null) {
            throw new IllegalArgumentException("Vui lòng chọn căn hộ");
        }

        KhoanThu khoanThu = khoanThuRepository.findById(request.getKhoanThuId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy khoản thu"));
        CanHo canHo = canHoRepository.findById(request.getCanHoId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy căn hộ"));

        if (nopTienRepository.findByKhoanThuIdAndCanHoId(khoanThu.getId(), canHo.getId()).isPresent()) {
            throw new IllegalArgumentException("Căn hộ " + canHo.getMaPhong() + " đã có bản ghi cho khoản thu này");
        }

        BigDecimal requiredAmount;
        if (khoanThu.getLoaiKhoanThu() == FeeCategory.TU_NGUYEN) {
            requiredAmount = BigDecimal.ZERO;
        } else if (request.getSoTienPhaiNop() != null) {
            requiredAmount = request.getSoTienPhaiNop().setScale(2, RoundingMode.HALF_UP);
        } else {
            BigDecimal donGia = khoanThu.getDonGia() != null ? khoanThu.getDonGia() : BigDecimal.ZERO;
            requiredAmount = canHo.getDienTich().multiply(donGia).setScale(2, RoundingMode.HALF_UP);
        }

        PaymentStatus targetStatus = request.getTrangThai() != null
                ? request.getTrangThai()
                : (khoanThu.getLoaiKhoanThu() == FeeCategory.TU_NGUYEN ? PaymentStatus.DA_NOP : PaymentStatus.CHUA_NOP);

        NopTien nopTien = NopTien.builder()
                .khoanThu(khoanThu)
                .canHo(canHo)
                .soTienPhaiNop(requiredAmount)
                .soTienDaNop(BigDecimal.ZERO)
                .trangThai(targetStatus)
                .build();

        applyPaymentStatusFields(nopTien, khoanThu, requiredAmount, targetStatus, request);

        NopTien saved = nopTienRepository.save(nopTien);
        return PaymentResponse.fromEntity(saved);
    }

    @Transactional
    public PaymentResponse updatePayment(Long id, PaymentUpsertRequest request) {
        NopTien nopTien = nopTienRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bản ghi công nợ / thu phí"));

        KhoanThu khoanThu = nopTien.getKhoanThu();
        BigDecimal requiredAmount;
        if (khoanThu.getLoaiKhoanThu() == FeeCategory.TU_NGUYEN) {
            requiredAmount = BigDecimal.ZERO;
        } else {
            BigDecimal existingRequired = nopTien.getSoTienPhaiNop() != null
                    ? nopTien.getSoTienPhaiNop().setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            if (request.getSoTienPhaiNop() != null
                    && request.getSoTienPhaiNop().setScale(2, RoundingMode.HALF_UP).compareTo(existingRequired) != 0) {
                throw new IllegalArgumentException("Không được chỉnh sửa số tiền phải nộp của khoản thu bắt buộc");
            }
            requiredAmount = existingRequired;
        }

        PaymentStatus targetStatus = request.getTrangThai() != null
                ? request.getTrangThai()
                : nopTien.getTrangThai();

        nopTien.setSoTienPhaiNop(requiredAmount);
        applyPaymentStatusFields(nopTien, khoanThu, requiredAmount, targetStatus, request);

        NopTien saved = nopTienRepository.save(nopTien);
        return PaymentResponse.fromEntity(saved);
    }

    @Transactional
    public void deletePayment(Long id) {
        NopTien nopTien = nopTienRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bản ghi công nợ / thu phí"));
        nopTienRepository.delete(nopTien);
    }

    private void applyPaymentStatusFields(
            NopTien nopTien,
            KhoanThu khoanThu,
            BigDecimal requiredAmount,
            PaymentStatus targetStatus,
            PaymentUpsertRequest request
    ) {
        if (targetStatus == PaymentStatus.DA_NOP) {
            BigDecimal paidAmount = request.getSoTienDaNop() != null
                    ? request.getSoTienDaNop().setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            if (paidAmount.compareTo(BigDecimal.ZERO) <= 0) {
                throw new IllegalArgumentException("Số tiền đã nộp phải lớn hơn 0 khi trạng thái là Đã nộp");
            }
            if (khoanThu.getLoaiKhoanThu() == FeeCategory.BAT_BUOC && requiredAmount.compareTo(BigDecimal.ZERO) > 0) {
                if (paidAmount.compareTo(requiredAmount) != 0) {
                    throw new IllegalArgumentException("Khoản thu bắt buộc phải nộp đúng bằng số tiền phải nộp");
                }
                paidAmount = requiredAmount;
            }
            if (request.getNguoiNop() == null || request.getNguoiNop().isBlank()) {
                throw new IllegalArgumentException("Vui lòng nhập họ tên người nộp khi trạng thái là Đã nộp");
            }
            nopTien.setSoTienDaNop(paidAmount);
            nopTien.setNguoiNop(request.getNguoiNop().trim());
            if (nopTien.getNgayNop() == null) {
                nopTien.setNgayNop(LocalDateTime.now());
            }
            nopTien.setTrangThai(PaymentStatus.DA_NOP);
        } else {
            nopTien.setSoTienDaNop(BigDecimal.ZERO);
            nopTien.setNguoiNop(null);
            nopTien.setNgayNop(null);
            nopTien.setTrangThai(PaymentStatus.CHUA_NOP);
        }
    }
}
