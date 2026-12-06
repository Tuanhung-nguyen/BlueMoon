package com.bluemoon.repository;

import com.bluemoon.common.enums.VehicleStatus;
import com.bluemoon.common.enums.VehicleType;
import com.bluemoon.entity.PhuongTien;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PhuongTienRepository extends JpaRepository<PhuongTien, Long> {
    // === TV5: SERVICES V2 QUERIES ===
    List<PhuongTien> findByCanHoId(Long canHoId);
    List<PhuongTien> findByTrangThai(VehicleStatus trangThai);
    boolean existsByBienSo(String bienSo);
    boolean existsByBienSoAndIdNot(String bienSo, Long id);

    @Query("""
            SELECT p FROM PhuongTien p
            JOIN FETCH p.canHo c
            WHERE (:maPhong IS NULL OR :maPhong = '' OR LOWER(c.maPhong) LIKE LOWER(CONCAT('%', :maPhong, '%')))
              AND (:loaiXe IS NULL OR p.loaiXe = :loaiXe)
              AND (:trangThai IS NULL OR p.trangThai = :trangThai)
            ORDER BY p.id DESC
            """)
    List<PhuongTien> searchVehicles(
            @Param("maPhong") String maPhong,
            @Param("loaiXe") VehicleType loaiXe,
            @Param("trangThai") VehicleStatus trangThai
    );

    @Query("SELECT p FROM PhuongTien p JOIN FETCH p.canHo WHERE p.trangThai = :trangThai")
    List<PhuongTien> findByTrangThaiWithCanHo(@Param("trangThai") VehicleStatus trangThai);

    // === TV4: STATISTICS QUERIES ===
    long countByTrangThai(VehicleStatus trangThai);
    long countByTrangThaiAndLoaiXe(VehicleStatus trangThai, VehicleType loaiXe);
}
