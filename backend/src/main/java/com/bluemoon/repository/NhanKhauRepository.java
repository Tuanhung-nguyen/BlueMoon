package com.bluemoon.repository;

import com.bluemoon.common.enums.ResidentStatus;
import com.bluemoon.entity.NhanKhau;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NhanKhauRepository extends JpaRepository<NhanKhau, Long> {
    // === TV2: RESIDENT QUERIES ===
    List<NhanKhau> findByCanHoId(Long canHoId);
    boolean existsByCccd(String cccd);

    // === TV4: STATISTICS QUERIES ===
    long countByTrangThaiCuTruNot(ResidentStatus trangThaiCuTru);
    long countByTrangThaiCuTru(ResidentStatus trangThaiCuTru);

    @Query("SELECT nk.canHo.id, nk.hoTen, nk.soDienThoai, nk.quanHeChuHo FROM NhanKhau nk WHERE nk.trangThaiCuTru <> :daChuyenDi")
    List<Object[]> findActiveResidentSummaries(@Param("daChuyenDi") ResidentStatus daChuyenDi);
}
