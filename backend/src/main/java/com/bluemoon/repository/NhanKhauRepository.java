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
    List<NhanKhau> findByCanHoIdAndTrangThaiCuTruNot(Long canHoId, ResidentStatus trangThaiCuTru);
    boolean existsByCccd(String cccd);
    boolean existsByCccdAndIdNot(String cccd, Long id);

    @Query("SELECT n FROM NhanKhau n JOIN FETCH n.canHo c WHERE " +
           "(:hoTen IS NULL OR LOWER(n.hoTen) LIKE LOWER(CONCAT('%', :hoTen, '%'))) AND " +
           "(:cccd IS NULL OR n.cccd LIKE CONCAT('%', :cccd, '%')) AND " +
           "(:maPhong IS NULL OR LOWER(c.maPhong) LIKE LOWER(CONCAT('%', :maPhong, '%'))) AND " +
           "(:trangThaiCuTru IS NULL OR n.trangThaiCuTru = :trangThaiCuTru) " +
           "ORDER BY c.maPhong ASC, n.id ASC")
    List<NhanKhau> searchResidents(
            @Param("hoTen") String hoTen,
            @Param("cccd") String cccd,
            @Param("maPhong") String maPhong,
            @Param("trangThaiCuTru") ResidentStatus trangThaiCuTru);

    // === TV4: STATISTICS QUERIES ===
    long countByTrangThaiCuTruNot(ResidentStatus trangThaiCuTru);
    long countByTrangThaiCuTru(ResidentStatus trangThaiCuTru);

    @Query("SELECT nk.canHo.id, nk.hoTen, nk.soDienThoai, nk.quanHeChuHo FROM NhanKhau nk WHERE nk.trangThaiCuTru <> :daChuyenDi")
    List<Object[]> findActiveResidentSummaries(@Param("daChuyenDi") ResidentStatus daChuyenDi);
}
