package com.bluemoon.modules.servicesv2.service;

import com.bluemoon.common.enums.FeeCategory;
import com.bluemoon.common.enums.FeeGroup;
import com.bluemoon.common.enums.PaymentStatus;
import com.bluemoon.common.enums.VehicleStatus;
import com.bluemoon.common.enums.VehicleType;
import com.bluemoon.entity.CanHo;
import com.bluemoon.entity.KhoanThu;
import com.bluemoon.entity.NopTien;
import com.bluemoon.entity.PhuongTien;
import com.bluemoon.modules.servicesv2.dto.ApartmentOptionResponse;
import com.bluemoon.modules.servicesv2.dto.ParkingFeeGenerateRequest;
import com.bluemoon.modules.servicesv2.dto.ParkingFeeGenerateResponse;
import com.bluemoon.modules.servicesv2.dto.VehicleRequest;
import com.bluemoon.modules.servicesv2.dto.VehicleResponse;
import com.bluemoon.repository.CanHoRepository;
import com.bluemoon.repository.KhoanThuRepository;
import com.bluemoon.repository.NopTienRepository;
import com.bluemoon.repository.PhuongTienRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class VehicleService {

    private static final BigDecimal MOTORBIKE_FEE = BigDecimal.valueOf(70_000L);
    private static final BigDecimal CAR_FEE = BigDecimal.valueOf(1_200_000L);

    private final PhuongTienRepository phuongTienRepository;
    private final CanHoRepository canHoRepository;
    private final KhoanThuRepository khoanThuRepository;
    private final NopTienRepository nopTienRepository;

    @Transactional(readOnly = true)
    public List<VehicleResponse> getVehicles(String maPhong, VehicleType loaiXe, VehicleStatus trangThai) {
        return phuongTienRepository.searchVehicles(maPhong, loaiXe, trangThai).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ApartmentOptionResponse> getApartments() {
        return canHoRepository.findAll().stream()
                .sorted(Comparator.comparing(CanHo::getMaPhong))
                .map(c -> ApartmentOptionResponse.builder()
                        .id(c.getId())
                        .maPhong(c.getMaPhong())
                        .tang(c.getTang())
                        .trangThai(c.getTrangThai())
                        .build())
                .toList();
    }

    @Transactional
    public VehicleResponse createVehicle(VehicleRequest request) {
        String normalizedBienSo = normalizeBienSo(request.getBienSo());
        if (phuongTienRepository.existsByBienSo(normalizedBienSo)) {
            throw new IllegalArgumentException("Biển số xe đã tồn tại: " + normalizedBienSo);
        }

        CanHo canHo = resolveCanHo(request);
        PhuongTien vehicle = PhuongTien.builder()
                .canHo(canHo)
                .bienSo(normalizedBienSo)
                .loaiXe(request.getLoaiXe())
                .tenXe(request.getTenXe() != null ? request.getTenXe().trim() : null)
                .ngayDangKy(request.getNgayDangKy() != null ? request.getNgayDangKy() : LocalDate.now())
                .trangThai(request.getTrangThai() != null ? request.getTrangThai() : VehicleStatus.DANG_SU_DUNG)
                .build();

        return toResponse(phuongTienRepository.save(vehicle));
    }

    @Transactional
    public VehicleResponse updateVehicle(Long id, VehicleRequest request) {
        PhuongTien vehicle = phuongTienRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy phương tiện với ID: " + id));

        String normalizedBienSo = normalizeBienSo(request.getBienSo());
        if (phuongTienRepository.existsByBienSoAndIdNot(normalizedBienSo, id)) {
            throw new IllegalArgumentException("Biển số xe đã tồn tại: " + normalizedBienSo);
        }

        CanHo canHo = resolveCanHo(request);
        vehicle.setCanHo(canHo);
        vehicle.setBienSo(normalizedBienSo);
        vehicle.setLoaiXe(request.getLoaiXe());
        vehicle.setTenXe(request.getTenXe() != null ? request.getTenXe().trim() : null);
        if (request.getNgayDangKy() != null) {
            vehicle.setNgayDangKy(request.getNgayDangKy());
        }
        if (request.getTrangThai() != null) {
            vehicle.setTrangThai(request.getTrangThai());
        }

        return toResponse(phuongTienRepository.save(vehicle));
    }

    @Transactional
    public ParkingFeeGenerateResponse generateParkingFee(ParkingFeeGenerateRequest request) {
        String thangNam = request.getThangNam().trim();
        LocalDate hanNop = request.getHanNop() != null
                ? request.getHanNop()
                : YearMonth.parse(thangNam).atEndOfMonth();

        KhoanThu khoanThu = khoanThuRepository.findFirstByNhomPhiAndThangNam(FeeGroup.GUI_XE, thangNam)
                .orElseGet(() -> KhoanThu.builder()
                        .tenKhoanThu("Phí gửi xe tháng " + formatMonthYear(thangNam))
                        .loaiKhoanThu(FeeCategory.BAT_BUOC)
                        .nhomPhi(FeeGroup.GUI_XE)
                        .donGia(BigDecimal.ZERO)
                        .thangNam(thangNam)
                        .hanNop(hanNop)
                        .build());

        if (request.getHanNop() != null) {
            khoanThu.setHanNop(hanNop);
        }
        final KhoanThu savedKhoanThu = khoanThuRepository.save(khoanThu);

        List<PhuongTien> activeVehicles = phuongTienRepository.findByTrangThaiWithCanHo(VehicleStatus.DANG_SU_DUNG);
        Map<CanHo, List<PhuongTien>> vehiclesByApartment = activeVehicles.stream()
                .collect(Collectors.groupingBy(PhuongTien::getCanHo));

        List<ParkingFeeGenerateResponse.ApartmentParkingFeeItem> details = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        List<CanHo> sortedApartments = vehiclesByApartment.keySet().stream()
                .sorted(Comparator.comparing(CanHo::getMaPhong))
                .toList();

        for (CanHo canHo : sortedApartments) {
            List<PhuongTien> list = vehiclesByApartment.get(canHo);
            long soXeMay = list.stream().filter(v -> v.getLoaiXe() == VehicleType.XE_MAY).count();
            long soOTo = list.stream().filter(v -> v.getLoaiXe() == VehicleType.O_TO).count();

            BigDecimal amount = MOTORBIKE_FEE.multiply(BigDecimal.valueOf(soXeMay))
                    .add(CAR_FEE.multiply(BigDecimal.valueOf(soOTo)));

            NopTien nopTien = nopTienRepository.findByKhoanThuIdAndCanHoId(savedKhoanThu.getId(), canHo.getId())
                    .orElseGet(() -> NopTien.builder()
                            .khoanThu(savedKhoanThu)
                            .canHo(canHo)
                            .soTienPhaiNop(amount)
                            .soTienDaNop(BigDecimal.ZERO)
                            .trangThai(PaymentStatus.CHUA_NOP)
                            .build());

            if (nopTien.getId() != null && nopTien.getTrangThai() == PaymentStatus.CHUA_NOP) {
                nopTien.setSoTienPhaiNop(amount);
            }
            nopTien = nopTienRepository.save(nopTien);

            totalAmount = totalAmount.add(nopTien.getSoTienPhaiNop());
            details.add(ParkingFeeGenerateResponse.ApartmentParkingFeeItem.builder()
                    .canHoId(canHo.getId())
                    .maPhong(canHo.getMaPhong())
                    .soXeMay(soXeMay)
                    .soOTo(soOTo)
                    .soTienPhaiNop(nopTien.getSoTienPhaiNop())
                    .trangThai(nopTien.getTrangThai())
                    .build());
        }

        return ParkingFeeGenerateResponse.builder()
                .khoanThuId(savedKhoanThu.getId())
                .tenKhoanThu(savedKhoanThu.getTenKhoanThu())
                .thangNam(savedKhoanThu.getThangNam())
                .hanNop(savedKhoanThu.getHanNop())
                .soCanHoDuocTinhPhi(details.size())
                .tongTienPhatSinh(totalAmount)
                .chiTiet(details)
                .build();
    }

    private CanHo resolveCanHo(VehicleRequest request) {
        if (request.getCanHoId() != null) {
            return canHoRepository.findById(request.getCanHoId())
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy căn hộ với ID: " + request.getCanHoId()));
        }
        if (request.getMaPhong() != null && !request.getMaPhong().isBlank()) {
            return canHoRepository.findByMaPhong(request.getMaPhong().trim())
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy căn hộ mã: " + request.getMaPhong()));
        }
        throw new IllegalArgumentException("Vui lòng chọn căn hộ (maPhong hoặc canHoId)");
    }

    private String normalizeBienSo(String bienSo) {
        return bienSo.trim().toUpperCase();
    }

    private String formatMonthYear(String thangNam) {
        String[] parts = thangNam.split("-");
        return parts.length == 2 ? parts[1] + "/" + parts[0] : thangNam;
    }

    private VehicleResponse toResponse(PhuongTien vehicle) {
        CanHo canHo = vehicle.getCanHo();
        return VehicleResponse.builder()
                .id(vehicle.getId())
                .canHoId(canHo.getId())
                .maPhong(canHo.getMaPhong())
                .tang(canHo.getTang())
                .bienSo(vehicle.getBienSo())
                .loaiXe(vehicle.getLoaiXe())
                .tenXe(vehicle.getTenXe())
                .ngayDangKy(vehicle.getNgayDangKy())
                .trangThai(vehicle.getTrangThai())
                .build();
    }
}
