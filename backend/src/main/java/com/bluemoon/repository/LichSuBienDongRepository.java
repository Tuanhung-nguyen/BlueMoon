package com.bluemoon.repository;

import com.bluemoon.common.enums.MovementType;
import com.bluemoon.entity.LichSuBienDong;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface LichSuBienDongRepository extends JpaRepository<LichSuBienDong, Long> {
    // === TV2: RESIDENT QUERIES ===
    List<LichSuBienDong> findByNhanKhauIdOrderByNgayBatDauDesc(Long nhanKhauId);

    @Query("SELECT l FROM LichSuBienDong l JOIN FETCH l.nhanKhau n JOIN FETCH n.canHo c WHERE " +
           "(:loaiBienDong IS NULL OR l.loaiBienDong = :loaiBienDong) AND " +
           "(:fromDate IS NULL OR l.ngayBatDau >= :fromDate) AND " +
           "(:toDate IS NULL OR l.ngayBatDau <= :toDate) AND " +
           "(:keyword IS NULL OR LOWER(n.hoTen) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "   OR LOWER(c.maPhong) LIKE LOWER(CONCAT('%', :keyword, '%'))) " +
           "ORDER BY l.ngayBatDau DESC, l.id DESC")
    List<LichSuBienDong> searchMovements(
            @Param("loaiBienDong") MovementType loaiBienDong,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("keyword") String keyword);

    // === TV4: STATISTICS QUERIES ===
}
