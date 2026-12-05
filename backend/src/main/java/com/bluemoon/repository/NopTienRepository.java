package com.bluemoon.repository;

import com.bluemoon.common.enums.PaymentStatus;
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
    boolean existsByKhoanThuIdAndTrangThai(Long khoanThuId, PaymentStatus trangThai);
    long countByKhoanThuId(Long khoanThuId);
    long countByKhoanThuIdAndTrangThai(Long khoanThuId, PaymentStatus trangThai);

    @Query("""
            SELECT n FROM NopTien n
            JOIN FETCH n.khoanThu k
            JOIN FETCH n.canHo c
            WHERE (:thangNam IS NULL OR :thangNam = '' OR k.thangNam = :thangNam)
              AND (:khoanThuId IS NULL OR k.id = :khoanThuId)
              AND (:maPhong IS NULL OR :maPhong = '' OR LOWER(c.maPhong) LIKE LOWER(CONCAT('%', :maPhong, '%')))
              AND (:trangThai IS NULL OR n.trangThai = :trangThai)
            ORDER BY k.thangNam DESC, c.maPhong ASC, n.id DESC
            """)
    List<NopTien> searchPayments(
            @Param("thangNam") String thangNam,
            @Param("khoanThuId") Long khoanThuId,
            @Param("maPhong") String maPhong,
            @Param("trangThai") PaymentStatus trangThai
    );

    // === TV4: STATISTICS QUERIES ===

    // === TV5: SERVICES V2 QUERIES ===
}
