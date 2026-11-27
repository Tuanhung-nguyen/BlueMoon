package com.bluemoon.repository;

import com.bluemoon.entity.NopTien;
import org.springframework.data.jpa.repository.JpaRepository;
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
}
