package com.bluemoon.modules.resident.service;

import com.bluemoon.common.enums.ApartmentStatus;
import com.bluemoon.common.enums.MovementType;
import com.bluemoon.common.enums.ResidentStatus;
import com.bluemoon.entity.CanHo;
import com.bluemoon.entity.LichSuBienDong;
import com.bluemoon.entity.NhanKhau;
import com.bluemoon.modules.resident.dto.MovementRequest;
import com.bluemoon.modules.resident.dto.MovementResponse;
import com.bluemoon.modules.resident.dto.ResidentRequest;
import com.bluemoon.modules.resident.dto.ResidentResponse;
import com.bluemoon.repository.CanHoRepository;
import com.bluemoon.repository.LichSuBienDongRepository;
import com.bluemoon.repository.NhanKhauRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ResidentService {

    private final NhanKhauRepository nhanKhauRepository;
    private final CanHoRepository canHoRepository;
    private final LichSuBienDongRepository lichSuBienDongRepository;

    @Transactional(readOnly = true)
    public List<ResidentResponse> getResidents(
            String hoTen,
            String cccd,
            String maPhong,
            ResidentStatus trangThaiCuTru) {
        return nhanKhauRepository.searchResidents(
                        cleanBlank(hoTen),
                        cleanBlank(cccd),
                        cleanBlank(maPhong),
                        trangThaiCuTru)
                .stream()
                .map(this::toResidentResponse)
                .toList();
    }

    @Transactional
    public ResidentResponse createResident(ResidentRequest request) {
        CanHo canHo = canHoRepository.findById(request.getCanHoId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy căn hộ với id = " + request.getCanHoId()));

        String cccd = cleanBlank(request.getCccd());
        if (cccd != null && nhanKhauRepository.existsByCccd(cccd)) {
            throw new IllegalArgumentException("Số CCCD '" + cccd + "' đã tồn tại trong hệ thống");
        }

        ResidentStatus status = request.getTrangThaiCuTru() != null
                ? request.getTrangThaiCuTru()
                : ResidentStatus.THUONG_TRU;

        NhanKhau nhanKhau = NhanKhau.builder()
                .canHo(canHo)
                .hoTen(request.getHoTen().trim())
                .ngaySinh(request.getNgaySinh())
                .gioiTinh(cleanBlank(request.getGioiTinh()))
                .cccd(cccd)
                .soDienThoai(cleanBlank(request.getSoDienThoai()))
                .quanHeChuHo(request.getQuanHeChuHo().trim())
                .trangThaiCuTru(status)
                .build();

        NhanKhau saved = nhanKhauRepository.save(nhanKhau);

        // Tự động chuyển căn hộ từ TRONG -> DANG_O khi có nhân khẩu mới đến ở
        if (canHo.getTrangThai() == ApartmentStatus.TRONG && status != ResidentStatus.DA_CHUYEN_DI) {
            canHo.setTrangThai(ApartmentStatus.DANG_O);
            canHoRepository.save(canHo);
        }

        // Tự động ghi nhận lịch sử CHUYEN_DEN vào bảng lich_su_bien_dong
        LichSuBienDong log = LichSuBienDong.builder()
                .nhanKhau(saved)
                .loaiBienDong(status == ResidentStatus.TAM_TRU ? MovementType.TAM_TRU : MovementType.CHUYEN_DEN)
                .ngayBatDau(LocalDate.now())
                .ghiChu("Thêm mới nhân khẩu vào căn hộ " + canHo.getMaPhong())
                .build();
        lichSuBienDongRepository.save(log);

        return toResidentResponse(saved);
    }

    @Transactional
    public ResidentResponse updateResident(Long id, ResidentRequest request) {
        NhanKhau nhanKhau = nhanKhauRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy nhân khẩu với id = " + id));

        CanHo canHo = canHoRepository.findById(request.getCanHoId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy căn hộ với id = " + request.getCanHoId()));

        String cccd = cleanBlank(request.getCccd());
        if (cccd != null && nhanKhauRepository.existsByCccdAndIdNot(cccd, id)) {
            throw new IllegalArgumentException("Số CCCD '" + cccd + "' đã thuộc về nhân khẩu khác");
        }

        nhanKhau.setCanHo(canHo);
        nhanKhau.setHoTen(request.getHoTen().trim());
        nhanKhau.setNgaySinh(request.getNgaySinh());
        nhanKhau.setGioiTinh(cleanBlank(request.getGioiTinh()));
        nhanKhau.setCccd(cccd);
        nhanKhau.setSoDienThoai(cleanBlank(request.getSoDienThoai()));
        nhanKhau.setQuanHeChuHo(request.getQuanHeChuHo().trim());
        if (request.getTrangThaiCuTru() != null) {
            nhanKhau.setTrangThaiCuTru(request.getTrangThaiCuTru());
        }

        NhanKhau updated = nhanKhauRepository.save(nhanKhau);

        if (canHo.getTrangThai() == ApartmentStatus.TRONG
                && updated.getTrangThaiCuTru() != ResidentStatus.DA_CHUYEN_DI) {
            canHo.setTrangThai(ApartmentStatus.DANG_O);
            canHoRepository.save(canHo);
        }

        return toResidentResponse(updated);
    }

    @Transactional
    public MovementResponse recordMovement(Long residentId, MovementRequest request) {
        NhanKhau nhanKhau = nhanKhauRepository.findById(residentId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy nhân khẩu với id = " + residentId));

        if (request.getNgayKetThuc() != null && request.getNgayKetThuc().isBefore(request.getNgayBatDau())) {
            throw new IllegalArgumentException("Ngày kết thúc không được nhỏ hơn ngày bắt đầu");
        }

        LichSuBienDong movement = LichSuBienDong.builder()
                .nhanKhau(nhanKhau)
                .loaiBienDong(request.getLoaiBienDong())
                .ngayBatDau(request.getNgayBatDau())
                .ngayKetThuc(request.getNgayKetThuc())
                .ghiChu(cleanBlank(request.getGhiChu()))
                .build();

        LichSuBienDong saved = lichSuBienDongRepository.save(movement);

        // Đồng bộ trạng thái cư trú của nhân khẩu theo loại biến động vừa khai báo
        switch (request.getLoaiBienDong()) {
            case TAM_TRU -> nhanKhau.setTrangThaiCuTru(ResidentStatus.TAM_TRU);
            case TAM_VANG -> nhanKhau.setTrangThaiCuTru(ResidentStatus.TAM_VANG);
            case CHUYEN_DEN -> nhanKhau.setTrangThaiCuTru(ResidentStatus.THUONG_TRU);
            case CHUYEN_DI -> nhanKhau.setTrangThaiCuTru(ResidentStatus.DA_CHUYEN_DI);
        }
        nhanKhauRepository.save(nhanKhau);

        // Nếu nhân khẩu chuyển đi và căn hộ không còn ai đang cư trú -> đổi căn hộ về TRONG
        CanHo canHo = nhanKhau.getCanHo();
        if (request.getLoaiBienDong() == MovementType.CHUYEN_DI) {
            List<NhanKhau> remaining = nhanKhauRepository
                    .findByCanHoIdAndTrangThaiCuTruNot(canHo.getId(), ResidentStatus.DA_CHUYEN_DI);
            if (remaining.isEmpty()) {
                canHo.setTrangThai(ApartmentStatus.TRONG);
                canHoRepository.save(canHo);
            }
        } else if (canHo.getTrangThai() == ApartmentStatus.TRONG) {
            canHo.setTrangThai(ApartmentStatus.DANG_O);
            canHoRepository.save(canHo);
        }

        return toMovementResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<MovementResponse> getMovements(
            MovementType loaiBienDong,
            LocalDate fromDate,
            LocalDate toDate,
            String keyword) {
        return lichSuBienDongRepository.searchMovements(
                        loaiBienDong,
                        fromDate,
                        toDate,
                        cleanBlank(keyword))
                .stream()
                .map(this::toMovementResponse)
                .toList();
    }

    private String cleanBlank(String value) {
        return (value != null && !value.isBlank()) ? value.trim() : null;
    }

    private ResidentResponse toResidentResponse(NhanKhau nk) {
        return ResidentResponse.builder()
                .id(nk.getId())
                .canHoId(nk.getCanHo().getId())
                .maPhong(nk.getCanHo().getMaPhong())
                .hoTen(nk.getHoTen())
                .ngaySinh(nk.getNgaySinh())
                .gioiTinh(nk.getGioiTinh())
                .cccd(nk.getCccd())
                .soDienThoai(nk.getSoDienThoai())
                .quanHeChuHo(nk.getQuanHeChuHo())
                .trangThaiCuTru(nk.getTrangThaiCuTru())
                .build();
    }

    private MovementResponse toMovementResponse(LichSuBienDong ls) {
        NhanKhau nk = ls.getNhanKhau();
        CanHo ch = nk.getCanHo();
        return MovementResponse.builder()
                .id(ls.getId())
                .nhanKhauId(nk.getId())
                .hoTen(nk.getHoTen())
                .cccd(nk.getCccd())
                .canHoId(ch.getId())
                .maPhong(ch.getMaPhong())
                .loaiBienDong(ls.getLoaiBienDong())
                .ngayBatDau(ls.getNgayBatDau())
                .ngayKetThuc(ls.getNgayKetThuc())
                .ghiChu(ls.getGhiChu())
                .build();
    }
}
