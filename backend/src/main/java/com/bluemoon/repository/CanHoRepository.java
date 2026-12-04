package com.bluemoon.repository;

import com.bluemoon.common.enums.ApartmentStatus;
import com.bluemoon.entity.CanHo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CanHoRepository extends JpaRepository<CanHo, Long> {
    // === TV2: RESIDENT QUERIES ===
    Optional<CanHo> findByMaPhong(String maPhong);
    boolean existsByMaPhong(String maPhong);

    // === TV3: FEE QUERIES ===
    List<CanHo> findByTrangThai(ApartmentStatus trangThai);

    // === TV4: STATISTICS QUERIES ===
    long countByTrangThai(ApartmentStatus trangThai);
    List<CanHo> findAllByOrderByMaPhongAsc();
}
