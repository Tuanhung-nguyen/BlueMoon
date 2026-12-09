package com.bluemoon.modules.statistics.service;

import com.bluemoon.common.enums.*;
import com.bluemoon.entity.CanHo;
import com.bluemoon.entity.KhoanThu;
import com.bluemoon.entity.NopTien;
import com.bluemoon.modules.statistics.dto.ContributionReportResponse;
import com.bluemoon.modules.statistics.dto.DashboardSummaryResponse;
import com.bluemoon.modules.statistics.dto.RevenueByGroupResponse;
import com.bluemoon.modules.statistics.dto.UnpaidApartmentResponse;
import com.bluemoon.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StatisticsServiceTest {

    @Mock
    private CanHoRepository canHoRepository;
    @Mock
    private NhanKhauRepository nhanKhauRepository;
    @Mock
    private PhuongTienRepository phuongTienRepository;
    @Mock
    private KhoanThuRepository khoanThuRepository;
    @Mock
    private NopTienRepository nopTienRepository;

    @InjectMocks
    private StatisticsService statisticsService;

    @Test
    void getDashboardSummary_calculatesKpisAndCompletionRate() {
        when(canHoRepository.countByTrangThai(ApartmentStatus.DANG_O)).thenReturn(5L);
        when(canHoRepository.countByTrangThai(ApartmentStatus.TRONG)).thenReturn(1L);
        when(nhanKhauRepository.countByTrangThaiCuTru(ResidentStatus.THUONG_TRU)).thenReturn(4L);
        when(nhanKhauRepository.countByTrangThaiCuTru(ResidentStatus.TAM_TRU)).thenReturn(1L);
        when(nhanKhauRepository.countByTrangThaiCuTru(ResidentStatus.TAM_VANG)).thenReturn(0L);
        when(nhanKhauRepository.countByTrangThaiCuTruNot(ResidentStatus.DA_CHUYEN_DI)).thenReturn(5L);
        when(phuongTienRepository.countByTrangThaiAndLoaiXe(VehicleStatus.DANG_SU_DUNG, VehicleType.XE_MAY)).thenReturn(2L);
        when(phuongTienRepository.countByTrangThaiAndLoaiXe(VehicleStatus.DANG_SU_DUNG, VehicleType.O_TO)).thenReturn(2L);
        when(phuongTienRepository.countByTrangThai(VehicleStatus.DANG_SU_DUNG)).thenReturn(4L);

        when(nopTienRepository.sumAmountsByThangNam("2026-11", FeeCategory.BAT_BUOC))
                .thenReturn(Collections.singletonList(new Object[]{
                        new BigDecimal("1316000.00"),
                        new BigDecimal("1106000.00")
                }));
        when(nopTienRepository.sumUnpaidDebtByThangNam("2026-11", PaymentStatus.CHUA_NOP))
                .thenReturn(Collections.singletonList(new Object[]{
                        new BigDecimal("410000.00"),
                        1L
                }));

        DashboardSummaryResponse summary = statisticsService.getDashboardSummary("2026-11");

        assertThat(summary.getThangNam()).isEqualTo("2026-11");
        assertThat(summary.getTongCanHo()).isEqualTo(6L);
        assertThat(summary.getCanHoDangO()).isEqualTo(5L);
        assertThat(summary.getCanHoTrong()).isEqualTo(1L);
        assertThat(summary.getTongNhanKhau()).isEqualTo(5L);
        assertThat(summary.getTongPhuongTien()).isEqualTo(4L);
        assertThat(summary.getTongPhaiThu()).isEqualByComparingTo("1316000.00");
        assertThat(summary.getTongDaThu()).isEqualByComparingTo("1106000.00");
        assertThat(summary.getTongConNo()).isEqualByComparingTo("410000.00");
        assertThat(summary.getSoHoChuaNop()).isEqualTo(1L);
        assertThat(summary.getTyLeHoanThanh()).isEqualTo(84.04);
    }

    @Test
    void getDashboardSummary_rejectsInvalidMonthFormat() {
        assertThatThrownBy(() -> statisticsService.getDashboardSummary("2026/11"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void getRevenueByGroup_returnsAllSevenFeeGroupsInOrder() {
        when(nopTienRepository.sumRevenueByGroupAndThangNam("2026-11"))
                .thenReturn(List.of(
                        new Object[]{FeeGroup.DICH_VU, new BigDecimal("787500"), new BigDecimal("377500")},
                        new Object[]{FeeGroup.DONG_GOP, BigDecimal.ZERO, new BigDecimal("200000")}
                ));
        when(nopTienRepository.sumUnpaidByGroupAndThangNam("2026-11", PaymentStatus.CHUA_NOP))
                .thenReturn(Collections.singletonList(
                        new Object[]{FeeGroup.DICH_VU, new BigDecimal("410000"), 1L}
                ));
        when(nopTienRepository.countPaidByGroupAndThangNam("2026-11", PaymentStatus.DA_NOP))
                .thenReturn(List.of(
                        new Object[]{FeeGroup.DICH_VU, 1L},
                        new Object[]{FeeGroup.DONG_GOP, 1L}
                ));

        List<RevenueByGroupResponse> groups = statisticsService.getRevenueByGroup("2026-11");

        assertThat(groups).hasSize(7);
        assertThat(groups).extracting(RevenueByGroupResponse::getNhomPhi)
                .containsExactly(FeeGroup.values());

        RevenueByGroupResponse dichVu = groups.get(0);
        assertThat(dichVu.getTongPhaiThu()).isEqualByComparingTo("787500");
        assertThat(dichVu.getTongDaThu()).isEqualByComparingTo("377500");
        assertThat(dichVu.getTongConNo()).isEqualByComparingTo("410000");
        assertThat(dichVu.getSoHoDaNop()).isEqualTo(1L);
        assertThat(dichVu.getSoHoChuaNop()).isEqualTo(1L);

        RevenueByGroupResponse dongGop = groups.get(2);
        assertThat(dongGop.getTongPhaiThu()).isEqualByComparingTo("0");
        assertThat(dongGop.getTongDaThu()).isEqualByComparingTo("200000");
        assertThat(dongGop.getTyLeHoanThanh()).isEqualTo(0.0);
    }

    @Test
    void getContributionsByYear_buildsHouseholdMatrixAndTotals() {
        KhoanThu fund = KhoanThu.builder()
                .id(3L)
                .tenKhoanThu("Quỹ vì người nghèo năm 2026")
                .loaiKhoanThu(FeeCategory.TU_NGUYEN)
                .nhomPhi(FeeGroup.DONG_GOP)
                .thangNam("2026-11")
                .hanNop(LocalDate.of(2026, 12, 15))
                .build();

        CanHo p0601 = CanHo.builder().id(3L).maPhong("P0601").tang(6).loaiCanHo(ApartmentType.NHA_O).trangThai(ApartmentStatus.DANG_O).build();
        CanHo p1001 = CanHo.builder().id(4L).maPhong("P1001").tang(10).loaiCanHo(ApartmentType.NHA_O).trangThai(ApartmentStatus.DANG_O).build();
        CanHo p1502 = CanHo.builder().id(5L).maPhong("P1502").tang(15).loaiCanHo(ApartmentType.NHA_O).trangThai(ApartmentStatus.TRONG).build();

        NopTien donation = NopTien.builder()
                .id(4L)
                .khoanThu(fund)
                .canHo(p0601)
                .soTienPhaiNop(BigDecimal.ZERO)
                .soTienDaNop(new BigDecimal("200000"))
                .trangThai(PaymentStatus.DA_NOP)
                .build();

        when(khoanThuRepository.findVoluntaryFundsByYear("2026", FeeCategory.TU_NGUYEN, FeeGroup.DONG_GOP))
                .thenReturn(List.of(fund));
        when(nopTienRepository.findDetailedByKhoanThuIdIn(List.of(3L)))
                .thenReturn(List.of(donation));
        when(nhanKhauRepository.findActiveResidentSummaries(ResidentStatus.DA_CHUYEN_DI))
                .thenReturn(List.of(
                        new Object[]{3L, "Trần Văn Minh", "0912345678", "Chủ hộ"},
                        new Object[]{4L, "Phạm Quang Huy", "0988112233", "Chủ hộ"}
                ));
        when(canHoRepository.findAllByOrderByMaPhongAsc())
                .thenReturn(List.of(p0601, p1001, p1502));

        ContributionReportResponse report = statisticsService.getContributionsByYear(2026);

        assertThat(report.getNam()).isEqualTo(2026);
        assertThat(report.getFunds()).hasSize(1);
        assertThat(report.getFunds().get(0).getTongTienQuyenGop()).isEqualByComparingTo("200000");
        assertThat(report.getFunds().get(0).getSoHoDaDong()).isEqualTo(1L);
        assertThat(report.getHouseholds()).hasSize(2);
        assertThat(report.getHouseholds().get(0).getTenChuHo()).isEqualTo("Trần Văn Minh");
        assertThat(report.getHouseholds().get(0).getTongDongGop()).isEqualByComparingTo("200000");
        assertThat(report.getHouseholds().get(1).getTongDongGop()).isEqualByComparingTo("0");
        assertThat(report.getTongCong()).isEqualByComparingTo("200000");
    }

    @Test
    void getUnpaidApartments_groupsByApartmentAndSortsByDebtDesc() {
        CanHo p0601 = CanHo.builder().id(3L).maPhong("P0601").tang(6).loaiCanHo(ApartmentType.NHA_O).build();
        CanHo p1001 = CanHo.builder().id(4L).maPhong("P1001").tang(10).loaiCanHo(ApartmentType.NHA_O).build();

        KhoanThu dv = KhoanThu.builder().id(1L).tenKhoanThu("Phí dịch vụ").nhomPhi(FeeGroup.DICH_VU).hanNop(LocalDate.of(2026, 11, 30)).build();
        KhoanThu ql = KhoanThu.builder().id(2L).tenKhoanThu("Phí quản lý").nhomPhi(FeeGroup.QUAN_LY).hanNop(LocalDate.of(2026, 11, 30)).build();

        NopTien debt1 = NopTien.builder().id(10L).canHo(p0601).khoanThu(dv).soTienPhaiNop(new BigDecimal("100000")).soTienDaNop(BigDecimal.ZERO).trangThai(PaymentStatus.CHUA_NOP).build();
        NopTien debt2 = NopTien.builder().id(11L).canHo(p1001).khoanThu(dv).soTienPhaiNop(new BigDecimal("410000")).soTienDaNop(BigDecimal.ZERO).trangThai(PaymentStatus.CHUA_NOP).build();
        NopTien debt3 = NopTien.builder().id(12L).canHo(p1001).khoanThu(ql).soTienPhaiNop(new BigDecimal("574000")).soTienDaNop(BigDecimal.ZERO).trangThai(PaymentStatus.CHUA_NOP).build();

        when(nopTienRepository.findUnpaidDetailedByThangNam("2026-11", PaymentStatus.CHUA_NOP))
                .thenReturn(List.of(debt1, debt2, debt3));
        when(nhanKhauRepository.findActiveResidentSummaries(ResidentStatus.DA_CHUYEN_DI))
                .thenReturn(Collections.singletonList(new Object[]{4L, "Phạm Quang Huy", "0988112233", "Chủ hộ"}));

        List<UnpaidApartmentResponse> result = statisticsService.getUnpaidApartments("2026-11");

        assertThat(result).hasSize(2);
        assertThat(result.get(0).getMaPhong()).isEqualTo("P1001");
        assertThat(result.get(0).getTongConNo()).isEqualByComparingTo("984000");
        assertThat(result.get(0).getSoKhoanChuaNop()).isEqualTo(2L);
        assertThat(result.get(0).getSoDienThoai()).isEqualTo("0988112233");
        assertThat(result.get(1).getMaPhong()).isEqualTo("P0601");
        assertThat(result.get(1).getTongConNo()).isEqualByComparingTo("100000");
    }
}
