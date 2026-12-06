package com.bluemoon.repository;

import com.bluemoon.common.enums.VehicleStatus;
import com.bluemoon.common.enums.VehicleType;
import com.bluemoon.entity.PhuongTien;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PhuongTienRepository extends JpaRepository<PhuongTien, Long> {
    // === TV5: SERVICES V2 QUERIES ===
    List<PhuongTien> findByCanHoId(Long canHoId);
    List<PhuongTien> findByTrangThai(VehicleStatus trangThai);
    boolean existsByBienSo(String bienSo);

    // === TV4: STATISTICS QUERIES ===
    long countByTrangThai(VehicleStatus trangThai);
    long countByTrangThaiAndLoaiXe(VehicleStatus trangThai, VehicleType loaiXe);
}
