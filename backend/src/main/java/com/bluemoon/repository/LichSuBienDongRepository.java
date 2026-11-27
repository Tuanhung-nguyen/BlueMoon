package com.bluemoon.repository;

import com.bluemoon.entity.LichSuBienDong;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LichSuBienDongRepository extends JpaRepository<LichSuBienDong, Long> {
    // === TV2: RESIDENT QUERIES ===
    List<LichSuBienDong> findByNhanKhauIdOrderByNgayBatDauDesc(Long nhanKhauId);

    // === TV4: STATISTICS QUERIES ===
}
