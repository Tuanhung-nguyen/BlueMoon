package com.bluemoon.repository;

import com.bluemoon.common.enums.FeeGroup;
import com.bluemoon.entity.KhoanThu;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface KhoanThuRepository extends JpaRepository<KhoanThu, Long> {
    // === TV3: FEE QUERIES ===
    List<KhoanThu> findByThangNam(String thangNam);

    // === TV4: STATISTICS QUERIES ===

    // === TV5: SERVICES V2 QUERIES ===
    Optional<KhoanThu> findFirstByNhomPhiAndThangNam(FeeGroup nhomPhi, String thangNam);
}
