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
