-- ============================================================
-- BLUEMOON APARTMENT FEE MANAGEMENT SYSTEM
-- Seed Data (Sample Admin, Apartments, Residents, Vehicles, Fees)
-- ============================================================

SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

USE bluemoon_db;

-- 1. Tài khoản mẫu (Mật khẩu mặc định cho cả 2 tài khoản là: admin123 - đã mã hóa BCrypt)
INSERT INTO tai_khoan (username, password, full_name, email, phone, role) VALUES
('admin', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Trưởng Ban Quản Trị', 'admin@bluemoon.vn', '0901234567', 'ADMIN'),
('bqt01', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Nguyễn Văn Kế Toán', 'ketoan@bluemoon.vn', '0907654321', 'BAN_QUAN_TRI');

-- 2. Căn hộ mẫu (khớp kiến trúc 30 tầng BlueMoon)
INSERT INTO can_ho (ma_phong, tang, dien_tich, loai_can_ho, trang_thai) VALUES
('K0101', 1, 45.00, 'KIOT', 'DANG_O'),
('D0201', 2, 120.00, 'TANG_DE', 'DANG_O'),
('P0601', 6, 75.50, 'NHA_O', 'DANG_O'),
('P1001', 10, 82.00, 'NHA_O', 'DANG_O'),
('P1502', 15, 68.00, 'NHA_O', 'TRONG'),
('PH3001', 30, 180.00, 'PENTHOUSE', 'DANG_O');

-- 3. Nhân khẩu mẫu
INSERT INTO nhan_khau (can_ho_id, ho_ten, ngay_sinh, gioi_tinh, cccd, so_dien_thoai, quan_he_chu_ho, trang_thai_cu_tru) VALUES
(3, 'Trần Văn Minh', '1985-04-12', 'Nam', '001085012345', '0912345678', 'Chủ hộ', 'THUONG_TRU'),
(3, 'Lê Thị Hoa', '1988-09-20', 'Nữ', '001188054321', '0912345679', 'Vợ', 'THUONG_TRU'),
(3, 'Trần Gia Bảo', '2016-06-01', 'Nam', NULL, NULL, 'Con', 'THUONG_TRU'),
(4, 'Phạm Quang Huy', '1990-11-05', 'Nam', '001090099887', '0988112233', 'Chủ hộ', 'THUONG_TRU'),
(6, 'Nguyễn Hoàng Long', '1979-02-18', 'Nam', '001079066554', '0977554433', 'Chủ hộ', 'THUONG_TRU');

-- 4. Lịch sử biến động mẫu
INSERT INTO lich_su_bien_dong (nhan_khau_id, loai_bien_dong, ngay_bat_dau, ngay_ket_thuc, ghi_chu) VALUES
(1, 'CHUYEN_DEN', '2024-01-10', NULL, 'Chuyển về sinh sống tại căn hộ P0601'),
(4, 'CHUYEN_DEN', '2024-03-15', NULL, 'Nhận bàn giao căn hộ P1001');

-- 5. Phương tiện mẫu (v2.0)
INSERT INTO phuong_tien (can_ho_id, bien_so, loai_xe, ten_xe, ngay_dang_ky, trang_thai) VALUES
(3, '29E2-123.45', 'XE_MAY', 'Honda SH 125i', '2024-01-12', 'DANG_SU_DUNG'),
(3, '29E2-678.90', 'XE_MAY', 'Honda Vision', '2024-01-12', 'DANG_SU_DUNG'),
(4, '30K-456.78', 'O_TO', 'Mazda CX-5', '2024-03-20', 'DANG_SU_DUNG'),
(6, '30H-999.99', 'O_TO', 'Mercedes GLC 300', '2024-02-01', 'DANG_SU_DUNG');

-- 6. Khoản thu mẫu (tháng 2026-11)
INSERT INTO khoan_thu (ten_khoan_thu, loai_khoan_thu, nhom_phi, don_gia, thang_nam, han_nop) VALUES
('Phí dịch vụ chung cư tháng 11/2026', 'BAT_BUOC', 'DICH_VU', 5000.00, '2026-11', '2026-11-30'),
('Phí quản lý chung cư tháng 11/2026', 'BAT_BUOC', 'QUAN_LY', 7000.00, '2026-11', '2026-11-30'),
('Quỹ vì người nghèo năm 2026', 'TU_NGUYEN', 'DONG_GOP', 0.00, '2026-11', '2026-12-15');

-- 7. Nộp tiền mẫu
INSERT INTO nop_tien (khoan_thu_id, can_ho_id, so_tien_phai_nop, so_tien_da_nop, trang_thai, ngay_nop, nguoi_nop) VALUES
(1, 3, 377500.00, 377500.00, 'DA_NOP', '2026-11-10 09:30:00', 'Trần Văn Minh'),
(1, 4, 410000.00, 0.00, 'CHUA_NOP', NULL, NULL),
(2, 3, 528500.00, 528500.00, 'DA_NOP', '2026-11-10 09:30:00', 'Trần Văn Minh'),
(3, 3, 0.00, 200000.00, 'DA_NOP', '2026-11-12 14:15:00', 'Lê Thị Hoa');
