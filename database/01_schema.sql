-- ============================================================
-- BLUEMOON APARTMENT FEE MANAGEMENT SYSTEM
-- Database Schema (7 Normalized Tables - MySQL 8.0+)
-- ============================================================

SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

CREATE DATABASE IF NOT EXISTS bluemoon_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE bluemoon_db;

-- 1. Bảng Tài khoản Ban quản trị (TV1: auth)
CREATE TABLE IF NOT EXISTS tai_khoan (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE,
    phone VARCHAR(20),
    role ENUM('ADMIN', 'BAN_QUAN_TRI') NOT NULL DEFAULT 'BAN_QUAN_TRI',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Bảng Căn hộ (TV2: resident)
-- Quy ước tầng BlueMoon: Tầng 1 (KIOT), Tầng 2-5 (TANG_DE), Tầng 6-29 (NHA_O), Tầng 30 (PENTHOUSE)
CREATE TABLE IF NOT EXISTS can_ho (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ma_phong VARCHAR(20) NOT NULL UNIQUE,
    tang INT NOT NULL,
    dien_tich DECIMAL(10, 2) NOT NULL,
    loai_can_ho ENUM('KIOT', 'TANG_DE', 'NHA_O', 'PENTHOUSE') NOT NULL,
    trang_thai ENUM('TRONG', 'DANG_O') NOT NULL DEFAULT 'TRONG',
    CONSTRAINT chk_can_ho_tang CHECK (tang BETWEEN 1 AND 30),
    CONSTRAINT chk_can_ho_dien_tich CHECK (dien_tich > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Bảng Nhân khẩu (TV2: resident)
CREATE TABLE IF NOT EXISTS nhan_khau (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    can_ho_id BIGINT NOT NULL,
    ho_ten VARCHAR(100) NOT NULL,
    ngay_sinh DATE,
    gioi_tinh VARCHAR(10),
    cccd VARCHAR(20) UNIQUE NULL,
    so_dien_thoai VARCHAR(20) NULL,
    quan_he_chu_ho VARCHAR(50) NOT NULL,
    trang_thai_cu_tru ENUM('THUONG_TRU', 'TAM_TRU', 'TAM_VANG', 'DA_CHUYEN_DI') NOT NULL DEFAULT 'THUONG_TRU',
    CONSTRAINT fk_nhan_khau_can_ho FOREIGN KEY (can_ho_id) REFERENCES can_ho(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Bảng Lịch sử biến động nhân khẩu (TV2: resident)
CREATE TABLE IF NOT EXISTS lich_su_bien_dong (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nhan_khau_id BIGINT NOT NULL,
    loai_bien_dong ENUM('CHUYEN_DEN', 'CHUYEN_DI', 'TAM_TRU', 'TAM_VANG') NOT NULL,
    ngay_bat_dau DATE NOT NULL,
    ngay_ket_thuc DATE NULL,
    ghi_chu TEXT NULL,
    CONSTRAINT fk_lich_su_nhan_khau FOREIGN KEY (nhan_khau_id) REFERENCES nhan_khau(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Bảng Khoản thu (TV3: fee & TV5: servicesv2)
-- Gộp cả v1.0 (DICH_VU, QUAN_LY, DONG_GOP) và v2.0 (GUI_XE, DIEN, NUOC, INTERNET)
CREATE TABLE IF NOT EXISTS khoan_thu (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ten_khoan_thu VARCHAR(200) NOT NULL,
    loai_khoan_thu ENUM('BAT_BUOC', 'TU_NGUYEN') NOT NULL,
    nhom_phi ENUM('DICH_VU', 'QUAN_LY', 'DONG_GOP', 'GUI_XE', 'DIEN', 'NUOC', 'INTERNET') NOT NULL,
    don_gia DECIMAL(15, 2) DEFAULT 0.00,
    thang_nam VARCHAR(7) NOT NULL,
    han_nop DATE NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Bảng Nộp tiền / Công nợ (TV3: fee, TV4: statistics, TV5: servicesv2)
CREATE TABLE IF NOT EXISTS nop_tien (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    khoan_thu_id BIGINT NOT NULL,
    can_ho_id BIGINT NOT NULL,
    so_tien_phai_nop DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    so_tien_da_nop DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    trang_thai ENUM('CHUA_NOP', 'DA_NOP') NOT NULL DEFAULT 'CHUA_NOP',
    ngay_nop DATETIME NULL,
    nguoi_nop VARCHAR(100) NULL,
    CONSTRAINT fk_nop_tien_khoan_thu FOREIGN KEY (khoan_thu_id) REFERENCES khoan_thu(id) ON DELETE CASCADE,
    CONSTRAINT fk_nop_tien_can_ho FOREIGN KEY (can_ho_id) REFERENCES can_ho(id) ON DELETE RESTRICT,
    CONSTRAINT uq_nop_tien_khoan_thu_can_ho UNIQUE (khoan_thu_id, can_ho_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Bảng Phương tiện v2.0 (TV5: servicesv2)
CREATE TABLE IF NOT EXISTS phuong_tien (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    can_ho_id BIGINT NOT NULL,
    bien_so VARCHAR(20) NOT NULL UNIQUE,
    loai_xe ENUM('XE_MAY', 'O_TO') NOT NULL,
    ten_xe VARCHAR(100) NULL,
    ngay_dang_ky DATE NOT NULL,
    trang_thai ENUM('DANG_SU_DUNG', 'NGUNG_SU_DUNG') NOT NULL DEFAULT 'DANG_SU_DUNG',
    CONSTRAINT fk_phuong_tien_can_ho FOREIGN KEY (can_ho_id) REFERENCES can_ho(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
