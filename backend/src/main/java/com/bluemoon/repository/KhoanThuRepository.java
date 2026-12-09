package com.bluemoon.repository;

import com.bluemoon.common.enums.FeeCategory;
import com.bluemoon.common.enums.FeeGroup;
import com.bluemoon.entity.KhoanThu;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface KhoanThuRepository extends JpaRepository<KhoanThu, Long> {
    // === TV3: FEE QUERIES ===
    List<KhoanThu> findByThangNam(String thangNam);

    @Query("""
            SELECT k FROM KhoanThu k
            WHERE (:thangNam IS NULL OR :thangNam = '' OR k.thangNam = :thangNam)
              AND (:loaiKhoanThu IS NULL OR k.loaiKhoanThu = :loaiKhoanThu)
              AND (:nhomPhi IS NULL OR k.nhomPhi = :nhomPhi)
            ORDER BY k.thangNam DESC, k.id DESC
            """)
    List<KhoanThu> searchFees(
            @Param("thangNam") String thangNam,
            @Param("loaiKhoanThu") FeeCategory loaiKhoanThu,
            @Param("nhomPhi") FeeGroup nhomPhi
    );

    // === TV4: STATISTICS QUERIES ===
    @Query("SELECT MAX(kt.thangNam) FROM KhoanThu kt")
    Optional<String> findLatestThangNam();

    @Query("SELECT DISTINCT kt.thangNam FROM KhoanThu kt ORDER BY kt.thangNam DESC")
    List<String> findDistinctThangNamOrderByDesc();

    @Query("SELECT kt FROM KhoanThu kt WHERE kt.thangNam LIKE CONCAT(:nam, '-%') AND (kt.loaiKhoanThu = :tuNguyen OR kt.nhomPhi = :dongGop) ORDER BY kt.thangNam ASC, kt.id ASC")
    List<KhoanThu> findVoluntaryFundsByYear(@Param("nam") String nam,
                                            @Param("tuNguyen") FeeCategory tuNguyen,
                                            @Param("dongGop") FeeGroup dongGop);

    // === TV5: SERVICES V2 QUERIES ===
    Optional<KhoanThu> findFirstByNhomPhiAndThangNam(FeeGroup nhomPhi, String thangNam);
}
