package com.bluemoon.modules.statistics.service;

import com.bluemoon.common.enums.*;
import com.bluemoon.entity.CanHo;
import com.bluemoon.entity.KhoanThu;
import com.bluemoon.entity.NopTien;
import com.bluemoon.modules.statistics.dto.*;
import com.bluemoon.modules.statistics.dto.ContributionReportResponse.ContributionFundResponse;
import com.bluemoon.modules.statistics.dto.ContributionReportResponse.HouseholdContributionResponse;
import com.bluemoon.modules.statistics.dto.UnpaidApartmentResponse.UnpaidFeeDetailResponse;
import com.bluemoon.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Year;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StatisticsService {

    private static final Pattern MONTH_PATTERN = Pattern.compile("^\\d{4}-(0[1-9]|1[0-2])$");
    private static final DateTimeFormatter MONTH_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM");

    private static final Map<FeeGroup, String> FEE_GROUP_LABELS = Map.of(
            FeeGroup.DICH_VU, "Phí dịch vụ",
            FeeGroup.QUAN_LY, "Phí quản lý",
            FeeGroup.DONG_GOP, "Đóng góp tự nguyện",
            FeeGroup.GUI_XE, "Phí gửi xe",
            FeeGroup.DIEN, "Tiền điện",
            FeeGroup.NUOC, "Tiền nước",
            FeeGroup.INTERNET, "Internet"
    );

    private final CanHoRepository canHoRepository;
    private final NhanKhauRepository nhanKhauRepository;
    private final PhuongTienRepository phuongTienRepository;
    private final KhoanThuRepository khoanThuRepository;
    private final NopTienRepository nopTienRepository;

    /**
     * Trả về danh sách các kỳ (tháng/năm) đang có dữ liệu khoản thu để hỗ trợ bộ lọc UI.
     */
    public StatisticsPeriodsResponse getAvailablePeriods() {
        List<String> thangNams = khoanThuRepository.findDistinctThangNamOrderByDesc();
        List<Integer> nams = thangNams.stream()
                .map(m -> Integer.parseInt(m.substring(0, 4)))
                .distinct()
                .toList();

        String latestThangNam = thangNams.isEmpty()
                ? YearMonth.now().format(MONTH_FORMATTER)
                : thangNams.get(0);
        Integer latestNam = nams.isEmpty() ? Year.now().getValue() : nams.get(0);

        return StatisticsPeriodsResponse.builder()
                .thangNams(thangNams)
                .nams(nams)
                .latestThangNam(latestThangNam)
                .latestNam(latestNam)
                .build();
    }

    /**
     * Tổng quan KPI Dashboard theo tháng/năm.
     */
    public DashboardSummaryResponse getDashboardSummary(String thangNam) {
        String targetMonth = resolveThangNam(thangNam);

        long canHoDangO = canHoRepository.countByTrangThai(ApartmentStatus.DANG_O);
        long canHoTrong = canHoRepository.countByTrangThai(ApartmentStatus.TRONG);
        long tongCanHo = canHoDangO + canHoTrong;

        long thuongTru = nhanKhauRepository.countByTrangThaiCuTru(ResidentStatus.THUONG_TRU);
        long tamTru = nhanKhauRepository.countByTrangThaiCuTru(ResidentStatus.TAM_TRU);
        long tamVang = nhanKhauRepository.countByTrangThaiCuTru(ResidentStatus.TAM_VANG);
        long tongNhanKhau = nhanKhauRepository.countByTrangThaiCuTruNot(ResidentStatus.DA_CHUYEN_DI);

        long soXeMay = phuongTienRepository.countByTrangThaiAndLoaiXe(VehicleStatus.DANG_SU_DUNG, VehicleType.XE_MAY);
        long soOTo = phuongTienRepository.countByTrangThaiAndLoaiXe(VehicleStatus.DANG_SU_DUNG, VehicleType.O_TO);
        long tongPhuongTien = phuongTienRepository.countByTrangThai(VehicleStatus.DANG_SU_DUNG);

        BigDecimal tongPhaiThu = BigDecimal.ZERO;
        BigDecimal tongDaThu = BigDecimal.ZERO;
        List<Object[]> sumRows = nopTienRepository.sumAmountsByThangNam(targetMonth, FeeCategory.BAT_BUOC);
        if (!sumRows.isEmpty() && sumRows.get(0) != null) {
            Object[] row = sumRows.get(0);
            tongPhaiThu = toBigDecimal(row[0]);
            tongDaThu = toBigDecimal(row[1]);
        }

        BigDecimal tongConNo = BigDecimal.ZERO;
        long soHoChuaNop = 0L;
        List<Object[]> debtRows = nopTienRepository.sumUnpaidDebtByThangNam(targetMonth, PaymentStatus.CHUA_NOP);
        if (!debtRows.isEmpty() && debtRows.get(0) != null) {
            Object[] row = debtRows.get(0);
            tongConNo = toBigDecimal(row[0]);
            soHoChuaNop = toLong(row[1]);
        }

        return DashboardSummaryResponse.builder()
                .thangNam(targetMonth)
                .tongCanHo(tongCanHo)
                .canHoDangO(canHoDangO)
                .canHoTrong(canHoTrong)
                .tongNhanKhau(tongNhanKhau)
                .nhanKhauThuongTru(thuongTru)
                .nhanKhauTamTru(tamTru)
                .nhanKhauTamVang(tamVang)
                .tongPhuongTien(tongPhuongTien)
                .soXeMay(soXeMay)
                .soOTo(soOTo)
                .tongPhaiThu(tongPhaiThu)
                .tongDaThu(tongDaThu)
                .tongConNo(tongConNo)
                .soHoChuaNop(soHoChuaNop)
                .tyLeHoanThanh(computeCompletionRate(tongDaThu, tongPhaiThu))
                .build();
    }

    /**
     * Thống kê tổng tiền phải thu & đã thu theo đủ 7 nhóm phí trong một tháng.
     */
    public List<RevenueByGroupResponse> getRevenueByGroup(String thangNam) {
        String targetMonth = resolveThangNam(thangNam);

        Map<FeeGroup, BigDecimal> phaiThuMap = new EnumMap<>(FeeGroup.class);
        Map<FeeGroup, BigDecimal> daThuMap = new EnumMap<>(FeeGroup.class);
        for (Object[] row : nopTienRepository.sumRevenueByGroupAndThangNam(targetMonth)) {
            FeeGroup group = (FeeGroup) row[0];
            phaiThuMap.put(group, toBigDecimal(row[1]));
            daThuMap.put(group, toBigDecimal(row[2]));
        }

        Map<FeeGroup, BigDecimal> conNoMap = new EnumMap<>(FeeGroup.class);
        Map<FeeGroup, Long> chuaNopCountMap = new EnumMap<>(FeeGroup.class);
        for (Object[] row : nopTienRepository.sumUnpaidByGroupAndThangNam(targetMonth, PaymentStatus.CHUA_NOP)) {
            FeeGroup group = (FeeGroup) row[0];
            conNoMap.put(group, toBigDecimal(row[1]));
            chuaNopCountMap.put(group, toLong(row[2]));
        }

        Map<FeeGroup, Long> daNopCountMap = new EnumMap<>(FeeGroup.class);
        for (Object[] row : nopTienRepository.countPaidByGroupAndThangNam(targetMonth, PaymentStatus.DA_NOP)) {
            FeeGroup group = (FeeGroup) row[0];
            daNopCountMap.put(group, toLong(row[1]));
        }

        List<RevenueByGroupResponse> result = new ArrayList<>();
        for (FeeGroup group : FeeGroup.values()) {
            BigDecimal phaiThu = phaiThuMap.getOrDefault(group, BigDecimal.ZERO);
            BigDecimal daThu = daThuMap.getOrDefault(group, BigDecimal.ZERO);
            BigDecimal conNo = conNoMap.getOrDefault(group, BigDecimal.ZERO);
            long soHoDaNop = daNopCountMap.getOrDefault(group, 0L);
            long soHoChuaNop = chuaNopCountMap.getOrDefault(group, 0L);

            result.add(RevenueByGroupResponse.builder()
                    .nhomPhi(group)
                    .tenNhomPhi(FEE_GROUP_LABELS.getOrDefault(group, group.name()))
                    .tongPhaiThu(phaiThu)
                    .tongDaThu(daThu)
                    .tongConNo(conNo)
                    .soHoDaNop(soHoDaNop)
                    .soHoChuaNop(soHoChuaNop)
                    .tyLeHoanThanh(computeCompletionRate(daThu, phaiThu))
                    .build());
        }
        return result;
    }

    /**
     * Bảng tổng hợp các quỹ đóng góp tự nguyện theo từng hộ gia đình trong năm.
     */
    public ContributionReportResponse getContributionsByYear(Integer nam) {
        int targetYear = resolveNam(nam);

        List<KhoanThu> voluntaryFunds = khoanThuRepository.findVoluntaryFundsByYear(
                String.valueOf(targetYear),
                FeeCategory.TU_NGUYEN,
                FeeGroup.DONG_GOP
        );

        List<Long> fundIds = voluntaryFunds.stream().map(KhoanThu::getId).toList();
        List<NopTien> paymentRows = fundIds.isEmpty()
                ? Collections.emptyList()
                : nopTienRepository.findDetailedByKhoanThuIdIn(fundIds);

        // canHoId -> (khoanThuId -> soTienDaNop)
        Map<Long, Map<Long, BigDecimal>> apartmentFundMap = new HashMap<>();
        Map<Long, BigDecimal> fundTotalMap = new HashMap<>();
        Map<Long, Long> fundDonorCountMap = new HashMap<>();
        Set<Long> contributingApartmentIds = new HashSet<>();

        for (NopTien nt : paymentRows) {
            BigDecimal amount = nt.getSoTienDaNop() != null ? nt.getSoTienDaNop() : BigDecimal.ZERO;
            Long canHoId = nt.getCanHo().getId();
            Long khoanThuId = nt.getKhoanThu().getId();

            contributingApartmentIds.add(canHoId);
            apartmentFundMap
                    .computeIfAbsent(canHoId, k -> new LinkedHashMap<>())
                    .merge(khoanThuId, amount, BigDecimal::add);

            if (amount.compareTo(BigDecimal.ZERO) > 0) {
                fundTotalMap.merge(khoanThuId, amount, BigDecimal::add);
                fundDonorCountMap.merge(khoanThuId, 1L, Long::sum);
            }
        }

        List<ContributionFundResponse> fundDtos = voluntaryFunds.stream()
                .map(kt -> ContributionFundResponse.builder()
                        .khoanThuId(kt.getId())
                        .tenKhoanThu(kt.getTenKhoanThu())
                        .thangNam(kt.getThangNam())
                        .hanNop(kt.getHanNop())
                        .tongTienQuyenGop(fundTotalMap.getOrDefault(kt.getId(), BigDecimal.ZERO))
                        .soHoDaDong(fundDonorCountMap.getOrDefault(kt.getId(), 0L))
                        .build())
                .toList();

        Map<Long, ResidentContact> headMap = buildHeadOfHouseholdMap();
        List<CanHo> allApartments = canHoRepository.findAllByOrderByMaPhongAsc();

        List<HouseholdContributionResponse> householdDtos = new ArrayList<>();
        BigDecimal grandTotal = BigDecimal.ZERO;

        for (CanHo ch : allApartments) {
            boolean isOccupied = ch.getTrangThai() == ApartmentStatus.DANG_O;
            boolean hasRecord = contributingApartmentIds.contains(ch.getId());
            if (!isOccupied && !hasRecord) {
                continue;
            }

            Map<Long, BigDecimal> byFund = new LinkedHashMap<>();
            Map<Long, BigDecimal> recorded = apartmentFundMap.getOrDefault(ch.getId(), Collections.emptyMap());
            BigDecimal householdTotal = BigDecimal.ZERO;

            for (KhoanThu fund : voluntaryFunds) {
                BigDecimal val = recorded.getOrDefault(fund.getId(), BigDecimal.ZERO);
                byFund.put(fund.getId(), val);
                householdTotal = householdTotal.add(val);
            }
            grandTotal = grandTotal.add(householdTotal);

            ResidentContact contact = headMap.get(ch.getId());
            householdDtos.add(HouseholdContributionResponse.builder()
                    .canHoId(ch.getId())
                    .maPhong(ch.getMaPhong())
                    .tang(ch.getTang())
                    .loaiCanHo(ch.getLoaiCanHo())
                    .tenChuHo(contact != null ? contact.hoTen() : null)
                    .contributions(byFund)
                    .tongDongGop(householdTotal)
                    .build());
        }

        return ContributionReportResponse.builder()
                .nam(targetYear)
                .funds(fundDtos)
                .households(householdDtos)
                .tongCong(grandTotal)
                .build();
    }

    /**
     * Danh sách các căn hộ còn nợ phí trong tháng kèm chi tiết các khoản chưa đóng.
     */
    public List<UnpaidApartmentResponse> getUnpaidApartments(String thangNam) {
        String targetMonth = resolveThangNam(thangNam);

        List<NopTien> unpaidRows = nopTienRepository.findUnpaidDetailedByThangNam(targetMonth, PaymentStatus.CHUA_NOP);
        if (unpaidRows.isEmpty()) {
            return Collections.emptyList();
        }

        Map<Long, ResidentContact> headMap = buildHeadOfHouseholdMap();
        Map<Long, List<NopTien>> groupedByApartment = new LinkedHashMap<>();
        for (NopTien nt : unpaidRows) {
            groupedByApartment
                    .computeIfAbsent(nt.getCanHo().getId(), k -> new ArrayList<>())
                    .add(nt);
        }

        List<UnpaidApartmentResponse> result = new ArrayList<>();
        for (Map.Entry<Long, List<NopTien>> entry : groupedByApartment.entrySet()) {
            List<NopTien> rows = entry.getValue();
            CanHo ch = rows.get(0).getCanHo();
            ResidentContact contact = headMap.get(ch.getId());

            BigDecimal tongPhaiNop = BigDecimal.ZERO;
            BigDecimal tongDaNop = BigDecimal.ZERO;
            BigDecimal tongConNo = BigDecimal.ZERO;
            List<UnpaidFeeDetailResponse> details = new ArrayList<>();

            for (NopTien nt : rows) {
                KhoanThu kt = nt.getKhoanThu();
                BigDecimal phaiNop = nt.getSoTienPhaiNop() != null ? nt.getSoTienPhaiNop() : BigDecimal.ZERO;
                BigDecimal daNop = nt.getSoTienDaNop() != null ? nt.getSoTienDaNop() : BigDecimal.ZERO;
                BigDecimal conNo = phaiNop.subtract(daNop).max(BigDecimal.ZERO);

                tongPhaiNop = tongPhaiNop.add(phaiNop);
                tongDaNop = tongDaNop.add(daNop);
                tongConNo = tongConNo.add(conNo);

                details.add(UnpaidFeeDetailResponse.builder()
                        .nopTienId(nt.getId())
                        .khoanThuId(kt.getId())
                        .tenKhoanThu(kt.getTenKhoanThu())
                        .nhomPhi(kt.getNhomPhi())
                        .tenNhomPhi(FEE_GROUP_LABELS.getOrDefault(kt.getNhomPhi(), kt.getNhomPhi().name()))
                        .hanNop(kt.getHanNop())
                        .soTienPhaiNop(phaiNop)
                        .soTienDaNop(daNop)
                        .conNo(conNo)
                        .build());
            }

            result.add(UnpaidApartmentResponse.builder()
                    .canHoId(ch.getId())
                    .maPhong(ch.getMaPhong())
                    .tang(ch.getTang())
                    .loaiCanHo(ch.getLoaiCanHo())
                    .tenChuHo(contact != null ? contact.hoTen() : null)
                    .soDienThoai(contact != null ? contact.soDienThoai() : null)
                    .soKhoanChuaNop(details.size())
                    .tongPhaiNop(tongPhaiNop)
                    .tongDaNop(tongDaNop)
                    .tongConNo(tongConNo)
                    .chiTietKhoanNo(details)
                    .build());
        }

        result.sort(Comparator
                .comparing(UnpaidApartmentResponse::getTongConNo, Comparator.reverseOrder())
                .thenComparing(UnpaidApartmentResponse::getMaPhong));

        return result;
    }

    private String resolveThangNam(String thangNam) {
        if (thangNam == null || thangNam.isBlank()) {
            return khoanThuRepository.findLatestThangNam()
                    .orElseGet(() -> YearMonth.now().format(MONTH_FORMATTER));
        }
        String trimmed = thangNam.trim();
        if (!MONTH_PATTERN.matcher(trimmed).matches()) {
            throw new IllegalArgumentException("Tham số thangNam phải có định dạng YYYY-MM (ví dụ: 2026-11)");
        }
        return trimmed;
    }

    private int resolveNam(Integer nam) {
        if (nam == null) {
            return khoanThuRepository.findLatestThangNam()
                    .map(m -> Integer.parseInt(m.substring(0, 4)))
                    .orElseGet(() -> Year.now().getValue());
        }
        if (nam < 2000 || nam > 2100) {
            throw new IllegalArgumentException("Tham số nam phải nằm trong khoảng 2000 - 2100");
        }
        return nam;
    }

    private Map<Long, ResidentContact> buildHeadOfHouseholdMap() {
        List<Object[]> rows = nhanKhauRepository.findActiveResidentSummaries(ResidentStatus.DA_CHUYEN_DI);
        Map<Long, ResidentContact> headMap = new HashMap<>();
        for (Object[] row : rows) {
            Long canHoId = ((Number) row[0]).longValue();
            String hoTen = (String) row[1];
            String soDienThoai = (String) row[2];
            String quanHe = row[3] != null ? row[3].toString().trim().toLowerCase(Locale.ROOT) : "";

            if ("chủ hộ".equals(quanHe)) {
                headMap.put(canHoId, new ResidentContact(hoTen, soDienThoai));
            }
        }
        return headMap;
    }

    private double computeCompletionRate(BigDecimal daThu, BigDecimal phaiThu) {
        if (phaiThu == null || phaiThu.compareTo(BigDecimal.ZERO) <= 0) {
            return 0.0;
        }
        double rate = daThu.multiply(BigDecimal.valueOf(100))
                .divide(phaiThu, 2, RoundingMode.HALF_UP)
                .doubleValue();
        return Math.min(rate, 100.0);
    }

    private BigDecimal toBigDecimal(Object value) {
        if (value == null) {
            return BigDecimal.ZERO;
        }
        if (value instanceof BigDecimal bd) {
            return bd;
        }
        if (value instanceof Number num) {
            return BigDecimal.valueOf(num.doubleValue());
        }
        return new BigDecimal(value.toString());
    }

    private long toLong(Object value) {
        if (value == null) {
            return 0L;
        }
        if (value instanceof Number num) {
            return num.longValue();
        }
        return Long.parseLong(value.toString());
    }

    private record ResidentContact(String hoTen, String soDienThoai) {
    }
}
