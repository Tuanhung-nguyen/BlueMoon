package com.bluemoon.repository;

import com.bluemoon.common.enums.FeeGroup;
import com.bluemoon.entity.NopTien;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NopTienRepository extends JpaRepository<NopTien, Long> {
    // === TV3: FEE QUERIES ===
    List<NopTien> findByKhoanThuId(Long khoanThuId);
    List<NopTien> findByCanHoId(Long canHoId);
    Optional<NopTien> findByKhoanThuIdAndCanHoId(Long khoanThuId, Long canHoId);

    // === TV4: STATISTICS QUERIES ===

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
