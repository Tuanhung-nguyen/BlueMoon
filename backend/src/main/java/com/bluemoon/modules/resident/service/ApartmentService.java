package com.bluemoon.modules.resident.service;

import com.bluemoon.common.enums.ApartmentStatus;
import com.bluemoon.common.enums.ApartmentType;
import com.bluemoon.common.enums.ResidentStatus;
import com.bluemoon.entity.CanHo;
import com.bluemoon.entity.NhanKhau;
import com.bluemoon.modules.resident.dto.ApartmentDetailResponse;
import com.bluemoon.modules.resident.dto.ApartmentRequest;
import com.bluemoon.modules.resident.dto.ApartmentResponse;
import com.bluemoon.modules.resident.dto.ResidentResponse;
import com.bluemoon.repository.CanHoRepository;
import com.bluemoon.repository.NhanKhauRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ApartmentService {

    private final CanHoRepository canHoRepository;
    private final NhanKhauRepository nhanKhauRepository;

    @Transactional(readOnly = true)
    public List<ApartmentResponse> getApartments(
            Integer tang,
            ApartmentType loaiCanHo,
            ApartmentStatus trangThai,
            String maPhong) {
        String keyword = (maPhong != null && !maPhong.isBlank()) ? maPhong.trim() : null;
        return canHoRepository.searchApartments(tang, loaiCanHo, trangThai, keyword)
                .stream()
                .map(this::toApartmentResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ApartmentDetailResponse getApartmentDetail(Long id) {
        CanHo canHo = canHoRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy căn hộ với id = " + id));

        List<NhanKhau> activeResidents = nhanKhauRepository
                .findByCanHoIdAndTrangThaiCuTruNot(canHo.getId(), ResidentStatus.DA_CHUYEN_DI);

        List<ResidentResponse> residentDtos = activeResidents.stream()
                .map(this::toResidentResponse)
                .toList();

        return ApartmentDetailResponse.builder()
                .id(canHo.getId())
                .maPhong(canHo.getMaPhong())
                .tang(canHo.getTang())
                .dienTich(canHo.getDienTich())
                .loaiCanHo(canHo.getLoaiCanHo())
                .trangThai(canHo.getTrangThai())
                .chuHo(extractChuHo(activeResidents))
                .soNhanKhau(activeResidents.size())
                .danhSachNhanKhau(residentDtos)
                .build();
    }

    @Transactional
    public ApartmentResponse createApartment(ApartmentRequest request) {
        String maPhong = request.getMaPhong().trim().toUpperCase();
        if (canHoRepository.existsByMaPhong(maPhong)) {
            throw new IllegalArgumentException("Mã phòng '" + maPhong + "' đã tồn tại");
        }
        validateFloorRule(request.getTang(), request.getLoaiCanHo());

        CanHo canHo = CanHo.builder()
                .maPhong(maPhong)
                .tang(request.getTang())
                .dienTich(request.getDienTich())
                .loaiCanHo(request.getLoaiCanHo())
                .trangThai(request.getTrangThai() != null ? request.getTrangThai() : ApartmentStatus.TRONG)
                .build();

        return toApartmentResponse(canHoRepository.save(canHo));
    }

    @Transactional
    public ApartmentResponse updateApartment(Long id, ApartmentRequest request) {
        CanHo canHo = canHoRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy căn hộ với id = " + id));

        String maPhong = request.getMaPhong().trim().toUpperCase();
        if (canHoRepository.existsByMaPhongAndIdNot(maPhong, id)) {
            throw new IllegalArgumentException("Mã phòng '" + maPhong + "' đã thuộc về căn hộ khác");
        }
        validateFloorRule(request.getTang(), request.getLoaiCanHo());

        canHo.setMaPhong(maPhong);
        canHo.setTang(request.getTang());
        canHo.setDienTich(request.getDienTich());
        canHo.setLoaiCanHo(request.getLoaiCanHo());
        if (request.getTrangThai() != null) {
            canHo.setTrangThai(request.getTrangThai());
        }

        return toApartmentResponse(canHoRepository.save(canHo));
    }

    /**
     * Quy tắc kiến trúc tòa nhà BlueMoon (30 tầng):
     * - Tầng 1: KIOT
     * - Tầng 2 - 5: TANG_DE
     * - Tầng 6 - 29: NHA_O
     * - Tầng 30: PENTHOUSE
     */
    private void validateFloorRule(Integer tang, ApartmentType loaiCanHo) {
        ApartmentType expected;
        if (tang == 1) {
            expected = ApartmentType.KIOT;
        } else if (tang >= 2 && tang <= 5) {
            expected = ApartmentType.TANG_DE;
        } else if (tang >= 6 && tang <= 29) {
            expected = ApartmentType.NHA_O;
        } else {
            expected = ApartmentType.PENTHOUSE;
        }

        if (loaiCanHo != expected) {
            throw new IllegalArgumentException(
                    "Tầng " + tang + " của chung cư BlueMoon phải thuộc loại " + expected);
        }
    }

    private ApartmentResponse toApartmentResponse(CanHo canHo) {
        List<NhanKhau> activeResidents = nhanKhauRepository
                .findByCanHoIdAndTrangThaiCuTruNot(canHo.getId(), ResidentStatus.DA_CHUYEN_DI);

        return ApartmentResponse.builder()
                .id(canHo.getId())
                .maPhong(canHo.getMaPhong())
                .tang(canHo.getTang())
                .dienTich(canHo.getDienTich())
                .loaiCanHo(canHo.getLoaiCanHo())
                .trangThai(canHo.getTrangThai())
                .chuHo(extractChuHo(activeResidents))
                .soNhanKhau(activeResidents.size())
                .build();
    }

    private String extractChuHo(List<NhanKhau> residents) {
        return residents.stream()
                .filter(nk -> "chủ hộ".equalsIgnoreCase(nk.getQuanHeChuHo().trim()))
                .map(NhanKhau::getHoTen)
                .findFirst()
                .orElse(null);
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
}
