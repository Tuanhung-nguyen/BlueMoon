# BlueMoon Apartment Fee Management System

Hệ thống Quản lý Thu phí Chung cư BlueMoon (Bài tập lớn Nhập môn Công nghệ phần mềm — Nhóm 5 thành viên).

> **Tài liệu bắt buộc đọc cho 5 thành viên (và AI Agent):** Xem chi tiết phân công, quy tắc Git chống conflict và đặc tả API tại [docs/TEAM_GUIDE.md](docs/TEAM_GUIDE.md).

## Tech Stack
- **Backend:** Java 17+, Spring Boot 3.x (Spring Web, Spring Data JPA, Spring Security + JWT, Validation, Lombok, MySQL Driver)
- **Frontend:** ReactJS 18+ (Vite, React Router DOM v6, Axios, Ant Design)
- **Database:** MySQL 8.0+ (7 bảng chuẩn hóa)
- **Dev Environment:** Docker Compose (Local MySQL + tự động nạp `database/01_schema.sql` và `database/02_seed_data.sql`)

## Phân công 5 Module Độc lập
| Thành viên | Backend (`modules/`) | Frontend (`pages/`) | Phạm vi chính |
| :--- | :--- | :--- | :--- |
| **TV1** | `modules/auth` | `pages/auth` | Đăng nhập, Đăng ký, Hồ sơ, Đổi mật khẩu, JWT |
| **TV2** | `modules/resident` | `pages/resident` | Căn hộ (30 tầng), Nhân khẩu, Biến động cư trú |
| **TV3** | `modules/fee` | `pages/fee` | Tạo khoản thu v1.0, Thu phí & Gạch nợ |
| **TV4** | `modules/statistics` | `pages/statistics` | Dashboard, Biểu đồ 7 nhóm phí, Báo cáo quỹ & công nợ |
| **TV5** | `modules/servicesv2` | `pages/servicesv2` | Phương tiện & Phí gửi xe, Import thu hộ Điện/Nước/Internet |

## Hướng dẫn chạy nhanh (Local Development)

### 1. Khởi chạy Database MySQL bằng Docker
```bash
docker-compose up -d
```
MySQL sẽ chạy tại `localhost:3306` (database: `bluemoon_db`, user: `root`, pass: `root123`) và tự động tạo 7 bảng + dữ liệu mẫu.

### 2. Chạy Backend (Spring Boot)
```bash
cd backend
# Windows (không cần cài sẵn Maven):
.\mvnw.cmd spring-boot:run
# macOS / Linux:
./mvnw spring-boot:run
```
Mặc định chạy profile `dev` (trỏ tới Docker MySQL local) tại `http://localhost:8080`.
Để chạy kết nối DB Online chung (`prod`), tạo file `.env` từ `.env.example` và chạy với `-Dspring-boot.run.profiles=prod`.

### 3. Chạy Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Frontend chạy tại `http://localhost:5173`.
