package com.bluemoon.repository;

import com.bluemoon.common.enums.ApartmentStatus;
import com.bluemoon.common.enums.ApartmentType;
import com.bluemoon.entity.CanHo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CanHoRepository extends JpaRepository<CanHo, Long> {
    // === TV2: RESIDENT QUERIES ===
    Optional<CanHo> findByMaPhong(String maPhong);
    boolean existsByMaPhong(String maPhong);
    boolean existsByMaPhongAndIdNot(String maPhong, Long id);

    @Query("SELECT c FROM CanHo c WHERE " +
           "(:tang IS NULL OR c.tang = :tang) AND " +
           "(:loaiCanHo IS NULL OR c.loaiCanHo = :loaiCanHo) AND " +
           "(:trangThai IS NULL OR c.trangThai = :trangThai) AND " +
           "(:maPhong IS NULL OR LOWER(c.maPhong) LIKE LOWER(CONCAT('%', :maPhong, '%'))) " +
           "ORDER BY c.tang ASC, c.maPhong ASC")
    List<CanHo> searchApartments(
            @Param("tang") Integer tang,
            @Param("loaiCanHo") ApartmentType loaiCanHo,
            @Param("trangThai") ApartmentStatus trangThai,
            @Param("maPhong") String maPhong);

    // === TV3: FEE QUERIES ===
    List<CanHo> findByTrangThai(ApartmentStatus trangThai);

    // === TV4: STATISTICS QUERIES ===
    long countByTrangThai(ApartmentStatus trangThai);
    List<CanHo> findAllByOrderByMaPhongAsc();
}
