package com.bluemoon.repository;

import com.bluemoon.common.enums.FeeCategory;
import com.bluemoon.common.enums.FeeGroup;
import com.bluemoon.common.enums.PaymentStatus;
import com.bluemoon.entity.NopTien;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface NopTienRepository extends JpaRepository<NopTien, Long> {
    // === TV3: FEE QUERIES ===
    List<NopTien> findByKhoanThuId(Long khoanThuId);
    List<NopTien> findByCanHoId(Long canHoId);
    Optional<NopTien> findByKhoanThuIdAndCanHoId(Long khoanThuId, Long canHoId);
    boolean existsByKhoanThuIdAndTrangThai(Long khoanThuId, PaymentStatus trangThai);
    long countByKhoanThuId(Long khoanThuId);
    long countByKhoanThuIdAndTrangThai(Long khoanThuId, PaymentStatus trangThai);

    @Query("SELECT COALESCE(SUM(n.soTienDaNop), 0) FROM NopTien n WHERE n.khoanThu.id = :khoanThuId AND n.trangThai = :trangThai")
    BigDecimal sumPaidAmountByKhoanThuId(@Param("khoanThuId") Long khoanThuId, @Param("trangThai") PaymentStatus trangThai);

    @Query("""
            SELECT n FROM NopTien n
            JOIN FETCH n.khoanThu k
            JOIN FETCH n.canHo c
            WHERE (:thangNam IS NULL OR :thangNam = '' OR k.thangNam = :thangNam)
              AND (:khoanThuId IS NULL OR k.id = :khoanThuId)
              AND (:nhomPhi IS NULL OR k.nhomPhi = :nhomPhi)
              AND (:maPhong IS NULL OR :maPhong = '' OR LOWER(c.maPhong) LIKE LOWER(CONCAT('%', :maPhong, '%')))
              AND (:trangThai IS NULL OR n.trangThai = :trangThai)
            ORDER BY k.thangNam DESC, c.maPhong ASC, n.id DESC
            """)
    List<NopTien> searchPayments(
            @Param("thangNam") String thangNam,
            @Param("khoanThuId") Long khoanThuId,
            @Param("nhomPhi") FeeGroup nhomPhi,
            @Param("maPhong") String maPhong,
            @Param("trangThai") PaymentStatus trangThai
    );

    // === TV4: STATISTICS QUERIES ===
    @Query("SELECT SUM(nt.soTienPhaiNop), SUM(nt.soTienDaNop) FROM NopTien nt WHERE nt.khoanThu.thangNam = :thangNam AND nt.khoanThu.loaiKhoanThu = :loaiKhoanThu")
    List<Object[]> sumAmountsByThangNam(@Param("thangNam") String thangNam, @Param("loaiKhoanThu") FeeCategory loaiKhoanThu);

    @Query("SELECT SUM(nt.soTienPhaiNop - nt.soTienDaNop), COUNT(DISTINCT nt.canHo.id) FROM NopTien nt WHERE nt.khoanThu.thangNam = :thangNam AND nt.trangThai = :chuaNop AND nt.soTienPhaiNop > nt.soTienDaNop")
    List<Object[]> sumUnpaidDebtByThangNam(@Param("thangNam") String thangNam, @Param("chuaNop") PaymentStatus chuaNop);

    @Query("SELECT kt.nhomPhi, SUM(nt.soTienPhaiNop), SUM(nt.soTienDaNop) FROM NopTien nt JOIN nt.khoanThu kt WHERE kt.thangNam = :thangNam GROUP BY kt.nhomPhi")
    List<Object[]> sumRevenueByGroupAndThangNam(@Param("thangNam") String thangNam);

    @Query("SELECT kt.nhomPhi, SUM(nt.soTienPhaiNop - nt.soTienDaNop), COUNT(nt.id) FROM NopTien nt JOIN nt.khoanThu kt WHERE kt.thangNam = :thangNam AND nt.trangThai = :chuaNop AND nt.soTienPhaiNop > nt.soTienDaNop GROUP BY kt.nhomPhi")
    List<Object[]> sumUnpaidByGroupAndThangNam(@Param("thangNam") String thangNam, @Param("chuaNop") PaymentStatus chuaNop);

    @Query("SELECT kt.nhomPhi, COUNT(nt.id) FROM NopTien nt JOIN nt.khoanThu kt WHERE kt.thangNam = :thangNam AND nt.trangThai = :daNop GROUP BY kt.nhomPhi")
    List<Object[]> countPaidByGroupAndThangNam(@Param("thangNam") String thangNam, @Param("daNop") PaymentStatus daNop);

    @Query("SELECT nt FROM NopTien nt JOIN FETCH nt.khoanThu kt JOIN FETCH nt.canHo ch WHERE kt.thangNam = :thangNam AND nt.trangThai = :chuaNop AND nt.soTienPhaiNop > nt.soTienDaNop ORDER BY ch.maPhong ASC, kt.id ASC")
    List<NopTien> findUnpaidDetailedByThangNam(@Param("thangNam") String thangNam, @Param("chuaNop") PaymentStatus chuaNop);

    @Query("SELECT nt FROM NopTien nt JOIN FETCH nt.khoanThu kt JOIN FETCH nt.canHo ch WHERE kt.id IN :khoanThuIds")
    List<NopTien> findDetailedByKhoanThuIdIn(@Param("khoanThuIds") List<Long> khoanThuIds);

    // === TV5: SERVICES V2 QUERIES ===
    @Query("""
            SELECT n FROM NopTien n
            JOIN FETCH n.canHo c
            JOIN FETCH n.khoanThu k
            WHERE k.thangNam = :thangNam
              AND k.nhomPhi IN :nhomPhis
            ORDER BY k.nhomPhi ASC, c.maPhong ASC
            """)
    List<NopTien> findUtilitiesByThangNamAndNhomPhiIn(
            @Param("thangNam") String thangNam,
            @Param("nhomPhis") List<FeeGroup> nhomPhis
    );
}
