package com.bluemoon.repository;

import com.bluemoon.entity.NhanKhau;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NhanKhauRepository extends JpaRepository<NhanKhau, Long> {
    // === TV2: RESIDENT QUERIES ===
    List<NhanKhau> findByCanHoId(Long canHoId);
    boolean existsByCccd(String cccd);

    // === TV4: STATISTICS QUERIES ===
}
