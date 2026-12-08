package com.bluemoon.modules.fee.service;

import com.bluemoon.common.enums.FeeCategory;
import com.bluemoon.common.enums.FeeGroup;
import com.bluemoon.common.enums.PaymentStatus;
import com.bluemoon.entity.CanHo;
import com.bluemoon.entity.KhoanThu;
import com.bluemoon.entity.NopTien;
import com.bluemoon.modules.fee.dto.PayRequest;
import com.bluemoon.modules.fee.dto.PaymentResponse;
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

        if (nopTien.getKhoanThu().getLoaiKhoanThu() == FeeCategory.BAT_BUOC
                && request.getSoTienDaNop().compareTo(nopTien.getSoTienPhaiNop()) < 0) {
            throw new IllegalArgumentException("Số tiền nộp không được nhỏ hơn số tiền phải nộp");
        }

        nopTien.setSoTienDaNop(request.getSoTienDaNop().setScale(2, RoundingMode.HALF_UP));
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
}
