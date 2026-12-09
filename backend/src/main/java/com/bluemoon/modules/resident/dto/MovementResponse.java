package com.bluemoon.modules.resident.dto;

import com.bluemoon.common.enums.MovementType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MovementResponse {
    private Long id;
    private Long nhanKhauId;
    private String hoTen;
    private String cccd;
    private Long canHoId;
    private String maPhong;
    private MovementType loaiBienDong;
    private LocalDate ngayBatDau;
    private LocalDate ngayKetThuc;
    private String ghiChu;
}
