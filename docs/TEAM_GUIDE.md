# HƯỚNG DẪN LÀM VIỆC NHÓM & ĐẶC TẢ PHÁT TRIỂN — BLUEMOON MANAGEMENT

> Tài liệu này dành cho **5 thành viên trong nhóm** (và cũng được viết rõ ràng để có thể đưa trực tiếp cho **AI Coding Agent** đọc nhằm hỗ trợ code đúng chuẩn, không gây xung đột Git).

---

## 1. TỔNG QUAN HỆ THỐNG & KIẾN TRÚC

* **Mục tiêu:** Xây dựng hệ thống Web quản trị nội bộ cho **Ban Quản Trị (BQT) Chung cư BlueMoon** (30 tầng: Tầng 1 Kiot, Tầng 2–5 Tầng đế, Tầng 6–29 Nhà ở, Tầng 30 Penthouse) nhằm quản lý căn hộ, nhân khẩu, thu phí định kỳ (v1.0) và phí gửi xe, thu hộ điện/nước/internet (v2.0).
* **Công nghệ:**
  * **Backend:** Java 17+, Spring Boot 3.3.5 (Web, Data JPA, Security + JWT, Validation, Lombok, MySQL).
  * **Frontend:** React 18+, Vite, React Router DOM v6, Axios, Ant Design 5.
  * **Database:** MySQL 8.0 (chạy local qua Docker Compose hoặc kết nối DB Online chung qua profile `prod`).

### Luồng đi của 1 Request (Bắt buộc nắm rõ)
```text
Frontend (React Page)
   │  Gọi API bằng axiosClient (gửi JSON dưới dạng Request DTO, tự động đính kèm JWT Token)
   ▼
Backend Controller (modules/<ten_module>/controller/)
   │  Đón HTTP Request, kiểm tra @Valid, KHÔNG viết logic tính toán ở đây
   ▼
Backend Service (modules/<ten_module>/service/)
   │  Xử lý toàn bộ nghiệp vụ, tính toán, chuyển đổi giữa DTO ↔ Entity
   ▼
Shared Repository (repository/)
   │  Giao tiếp với MySQL bằng Spring Data JPA (findAll, save, hoặc @Query)
   ▼
Shared Entity (entity/) ↔ MySQL 8.0 (7 bảng chuẩn hóa)
   │
   ▼
Trả về JSON bọc trong ApiResponse<T> { code, message, data }
```

### Tóm tắt 7 bảng Database (`database/01_schema.sql`)
1. `tai_khoan`: Tài khoản Ban quản trị (`ADMIN`, `BAN_QUAN_TRI`).
2. `can_ho`: Thông tin căn hộ (`ma_phong`, `tang` 1–30, `dien_tich`, `loai_can_ho`, `trang_thai`: `TRONG`/`DANG_O`).
3. `nhan_khau`: Cư dân trong căn hộ (`cccd` cho phép `NULL` cho trẻ em, `trang_thai_cu_tru`: `THUONG_TRU`, `TAM_TRU`, `TAM_VANG`, `DA_CHUYEN_DI`).
4. `lich_su_bien_dong`: Lịch sử `CHUYEN_DEN`, `CHUYEN_DI`, `TAM_TRU`, `TAM_VANG` của nhân khẩu.
5. `khoan_thu`: Toàn bộ các đợt thu phí, gồm 7 `nhom_phi`: `DICH_VU`, `QUAN_LY`, `DONG_GOP`, `GUI_XE`, `DIEN`, `NUOC`, `INTERNET`.
6. `nop_tien`: Bảng công nợ & thu tiền trung tâm. Có ràng buộc `UNIQUE(khoan_thu_id, can_ho_id)`. Mọi khoản phí v1.0 & v2.0 đều sinh công nợ vào bảng này.
7. `phuong_tien`: Xe máy (`XE_MAY` — 70.000đ/tháng) và Ô tô (`O_TO` — 1.200.000đ/tháng) của các căn hộ.

---

## 2. QUY TẮC GIT & CHỐNG XUNG ĐỘT (MERGE CONFLICT)

### 2.1. Quy trình nhánh (Branching Workflow)
1. **KHÔNG BAO GIỜ** push code trực tiếp lên nhánh `main`.
2. Mỗi thành viên tạo nhánh riêng từ `main`:
   * TV1: `feat/tv1-auth`
   * TV2: `feat/tv2-resident`
   * TV3: `feat/tv3-fee`
   * TV4: `feat/tv4-statistics`
   * TV5: `feat/tv5-servicesv2`
3. Trước khi tạo Pull Request (PR) vào `main`, luôn kéo code mới nhất về nhánh mình:
   ```bash
   git checkout main
   git pull origin main
   git checkout feat/tvX-tenmodule
   git merge main
   ```

### 2.2. Danh sách File CẤM TỰ Ý SỬA (Shared Kernel)
Để tránh xung đột khi 5 người code cùng lúc, **không tự ý sửa** các file sau (nếu cần thay đổi, phải nhắn lên nhóm để thống nhất):
* `database/01_schema.sql`
* `backend/pom.xml`, `backend/src/main/resources/application*.yml`
* `backend/src/main/java/com/bluemoon/entity/*.java`
* `backend/src/main/java/com/bluemoon/common/**` (ApiResponse, GlobalExceptionHandler, Enums)
* `frontend/src/App.jsx`, `frontend/src/layouts/MainLayout.jsx`, `frontend/src/api/axiosClient.js`

### 2.3. Quy ước khi viết thêm hàm vào `repository/`
Mỗi file Repository đã chia sẵn các vùng comment:
```java
// === TV2: RESIDENT QUERIES ===
// === TV3: FEE QUERIES ===
// === TV4: STATISTICS QUERIES ===
// === TV5: SERVICES V2 QUERIES ===
```
**Chỉ được thêm hàm truy vấn của mình vào đúng vùng comment được đánh dấu** để Git có thể tự động merge mà không báo lỗi conflict.

### 2.4. Quy ước chuẩn API Response & Code Style
* **Backend:** Mọi endpoint trong Controller đều phải trả về `ResponseEntity<ApiResponse<T>>` (dùng `ApiResponse.success(data)` hoặc `ApiResponse.error(code, message)`).
* **Không trả trực tiếp Entity** ra Controller (đặc biệt là `TaiKhoan` chứa `password`, hoặc Entity có quan hệ `@ManyToOne(fetch = LAZY)` dễ gây lỗi JSON serialization). Luôn map sang **Response DTO**.
* **Frontend:** Luôn gọi API thông qua `import axiosClient from '../../api/axiosClient'` (không tạo instance axios mới). Vì `axiosClient` đã interceptor bóc sẵn `response.data`, nên kết quả nhận được chính là object `{ code, message, data }`.

---

## 3. HƯỚNG DẪN CHẠY DỰ ÁN LOCAL (5 PHÚT)

### Bước 1: Khởi chạy MySQL bằng Docker
Mở terminal tại thư mục gốc dự án:
```bash
docker-compose up -d
```
* MySQL chạy ở `localhost:3306`, database `bluemoon_db`, user `root`, password `root123`.
* Nếu muốn reset lại DB sạch từ đầu (chạy lại `01_schema.sql` và `02_seed_data.sql`):
  ```bash
  docker-compose down -v
  docker-compose up -d
  ```

### Bước 2: Chạy Backend (Spring Boot)
```bash
cd backend
# Windows (không cần cài Maven):
.\mvnw.cmd spring-boot:run
# macOS / Linux:
./mvnw spring-boot:run
```
* Chạy tại `http://localhost:8080` (mặc định dùng `application-dev.yml` kết nối vào Docker).
* Tài khoản seed mẫu: `admin` / `admin123` và `bqt01` / `admin123`.
* *Lưu ý:* Hiện tại `SecurityConfig.java` đang tạm mở `permitAll()` để TV2–TV5 có thể test API bằng Postman ngay mà không phải đợi TV1 hoàn thành JWT Filter.

### Bước 3: Chạy Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
* Mở trình duyệt tại `http://localhost:5173`.

---

## 4. KIẾN THỨC CẦN TÌM HIỂU NHANH ĐỂ LÀM ĐƯỢC VIỆC

Nếu bạn mới làm quen với Spring Boot + React, chỉ cần tập trung học nhanh 5 gạch đầu dòng sau (mất khoảng 2–3 giờ):
1. **Spring Boot REST API:** Các annotation `@RestController`, `@RequestMapping`, `@GetMapping`, `@PostMapping`, `@PutMapping`, `@DeleteMapping`, `@PathVariable`, `@RequestParam`, `@RequestBody`, `@Valid`.
2. **Spring Data JPA:** Hiểu cách Entity ánh xạ bảng, cách dùng `@Service`, `@Transactional`, và cách đặt tên hàm trong `JpaRepository` (ví dụ `findByCanHoId`, `existsByBienSo`) + viết `@Query` (JPQL hoặc Native SQL).
3. **Lombok:** Hiểu `@Data`, `@Builder`, `@RequiredArgsConstructor` (dùng để tự động tiêm Repository vào Service qua `private final ...Repository`).
4. **React Hooks & Axios:** `useState`, `useEffect`, `async/await` gọi `axiosClient.get(...)` / `axiosClient.post(...)`.
5. **Ant Design (antd):** Biết dùng 5 component cơ bản là đủ làm 90% giao diện: `Table`, `Modal`, `Form`, `Input`/`Select`, `Button`, `message` (thông báo thành công/lỗi).

---

## 5. CHI TIẾT CÔNG VIỆC & PHẠM VI FILE CỦA 5 THÀNH VIÊN

### 👤 TV1 — Phân hệ Xác thực & Tài khoản (`auth`)
* **Thư mục Backend:** `backend/src/main/java/com/bluemoon/modules/auth/{controller, service, dto}/`
* **File Frontend:** `frontend/src/pages/auth/{LoginPage, RegisterPage, ProfilePage}.jsx`
* **File cấu hình được phép cập nhật (khi hoàn thiện JWT):** `SecurityConfig.java`, thêm `JwtAuthenticationFilter.java` trong `config/`, và bật lại kiểm tra token trong `frontend/src/components/ProtectedRoute.jsx`.
* **APIs cần xây dựng:**
  * `POST /api/auth/login` — Kiểm tra `username`/`password` (BCrypt), trả JWT token + thông tin user.
  * `POST /api/auth/register` — Đăng ký tài khoản BQT mới, kiểm tra trùng `username`/`email`, mã hóa mật khẩu.
  * `GET /api/users/me` — Lấy thông tin tài khoản đang đăng nhập từ JWT.
  * `PUT /api/users/me` — Cập nhật `fullName`, `email`, `phone`.
  * `PUT /api/users/me/password` — Đổi mật khẩu (xác thực `oldPassword` trước khi lưu `newPassword`).
  * `GET /api/users` — *(Quyền `ADMIN`)* Xem danh sách tài khoản trong Ban quản trị.

---

### 👤 TV2 — Phân hệ Căn hộ & Nhân khẩu (`resident`)
* **Thư mục Backend:** `backend/src/main/java/com/bluemoon/modules/resident/{controller, service, dto}/`
* **File Frontend:** `frontend/src/pages/resident/{ApartmentListPage, ResidentListPage, MovementHistoryPage}.jsx`
* **APIs cần xây dựng:**
  * `GET /api/apartments` — Danh sách căn hộ (lọc theo `tang`, `loaiCanHo`, `trangThai`, tìm theo `maPhong`), kèm tên Chủ hộ & tổng nhân khẩu.
  * `POST /api/apartments`, `PUT /api/apartments/{id}`, `GET /api/apartments/{id}` — CRUD căn hộ. Validate tầng theo tòa BlueMoon (Tầng 1: `KIOT`, 2–5: `TANG_DE`, 6–29: `NHA_O`, 30: `PENTHOUSE`).
  * `GET /api/residents` — Tìm kiếm nhân khẩu theo `hoTen`, `cccd`, `maPhong`, `trangThaiCuTru`.
  * `POST /api/residents`, `PUT /api/residents/{id}` — Thêm/sửa nhân khẩu. Khi thêm nhân khẩu vào căn hộ đang `TRONG`, tự động đổi căn hộ sang `DANG_O` và ghi log `CHUYEN_DEN` vào `lich_su_bien_dong`.
  * `POST /api/residents/{id}/movements` — Khai báo `TAM_TRU`, `TAM_VANG`, `CHUYEN_DI`. Tự động cập nhật `trang_thai_cu_tru` trên bảng `nhan_khau` (khi `CHUYEN_DI` thì đổi sang `DA_CHUYEN_DI`, không xóa cứng).
  * `GET /api/residents/movements` — Xem lịch sử biến động (lọc theo loại biến động, từ ngày – đến ngày).

---

### 👤 TV3 — Phân hệ Khoản thu & Thu phí (`fee`)
* **Thư mục Backend:** `backend/src/main/java/com/bluemoon/modules/fee/{controller, service, dto}/`
* **File Frontend:** `frontend/src/pages/fee/{FeeCreatePage, FeeCollectionPage}.jsx`
* **APIs cần xây dựng:**
  * `GET /api/fees` — Danh sách khoản thu (lọc theo `thangNam`, `loaiKhoanThu`, `nhomPhi`).
  * `POST /api/fees` — Tạo khoản thu mới và **tự động sinh công nợ vào bảng `nop_tien`** cho tất cả căn hộ có `trang_thai = DANG_O`:
    * Nếu `nhom_phi` là `DICH_VU` hoặc `QUAN_LY` (`BAT_BUOC`): `so_tien_phai_nop = can_ho.dien_tich * khoan_thu.don_gia`, trạng thái `CHUA_NOP`.
    * Nếu `nhom_phi` là `DONG_GOP` (`TU_NGUYEN`): `so_tien_phai_nop = 0`, trạng thái `CHUA_NOP`.
  * `PUT /api/fees/{id}`, `DELETE /api/fees/{id}` — Sửa hoặc xóa khoản thu (chỉ cho xóa khi chưa có hộ nào `DA_NOP`).
  * `GET /api/payments` — Tra cứu công nợ/thu phí theo `thangNam`, `khoanThuId`, `maPhong`, `trangThai`.
  * `PUT /api/payments/{id}/pay` — Xác nhận thu tiền: ghi `so_tien_da_nop`, `nguoi_nop`, `ngay_nop = LocalDateTime.now()`, đổi `trang_thai = DA_NOP`. *(Gợi ý cộng điểm UI: hiển thị mã QR VietQR theo đúng số tiền trên Modal thu tiền).*

---

### 👤 TV4 — Phân hệ Thống kê & Báo cáo (`statistics`)
* **Thư mục Backend:** `backend/src/main/java/com/bluemoon/modules/statistics/{controller, service, dto}/`
* **File Frontend:** `frontend/src/pages/statistics/{DashboardPage, StatisticsReportPage}.jsx`
* **APIs cần xây dựng:**
  * `GET /api/dashboard/summary?thangNam=2026-11` — Tổng quan KPI: tổng số căn hộ (đang ở/trống), tổng nhân khẩu, tổng phương tiện, tổng tiền phải thu, tổng tiền đã thu, tỷ lệ hoàn thành (%).
  * `GET /api/statistics/revenue-by-group?thangNam=2026-11` — Tổng tiền Phải thu & Đã thu gom nhóm theo 7 `nhom_phi` (`DICH_VU`, `QUAN_LY`, `DONG_GOP`, `GUI_XE`, `DIEN`, `NUOC`, `INTERNET`) để vẽ biểu đồ.
  * `GET /api/statistics/contributions?nam=2026` — Bảng tổng hợp các quỹ đóng góp tự nguyện theo từng hộ gia đình (mô phỏng sổ giấy Hình 1-1 trong đề bài).
  * `GET /api/statistics/unpaid-apartments?thangNam=2026-11` — Danh sách các căn hộ còn nợ phí kèm tổng số tiền chưa đóng.

---

### 👤 TV5 — Phân hệ Mở rộng v2.0: Phương tiện & Thu hộ (`servicesv2`)
* **Thư mục Backend:** `backend/src/main/java/com/bluemoon/modules/servicesv2/{controller, service, dto}/`
* **File Frontend:** `frontend/src/pages/servicesv2/{VehicleManagementPage, UtilityImportPage}.jsx`
* **APIs cần xây dựng:**
  * `GET /api/vehicles`, `POST /api/vehicles`, `PUT /api/vehicles/{id}` — Quản lý xe máy/ô tô theo căn hộ (kiểm tra trùng `bien_so`, hỗ trợ lọc theo `maPhong`, `loaiXe`, `trangThai`).
  * `POST /api/vehicles/generate-fee` — Chốt phí gửi xe hàng tháng (`thangNam`, `hanNop`):
    * Tạo (hoặc tìm) khoản thu `nhom_phi = GUI_XE`, `loai_khoan_thu = BAT_BUOC` trong `khoan_thu`.
    * Quét các xe `DANG_SU_DUNG` theo từng căn hộ, tính: `so_tien_phai_nop = (soXeMay * 70000) + (soOTo * 1200000)` và lưu vào bảng `nop_tien`.
  * `POST /api/utilities/import` — Nhập/Import bảng kê thu hộ (`nhomPhi`: `DIEN` / `NUOC` / `INTERNET`, `thangNam`, `hanNop`, danh sách `{ maPhong, soTien }`):
    * Tạo (hoặc tìm) khoản thu tương ứng trong `khoan_thu`.
    * Tạo hoặc cập nhật `so_tien_phai_nop` của từng hộ vào bảng `nop_tien`.
  * `GET /api/utilities?thangNam=2026-11&nhomPhi=DIEN` — Xem danh sách hóa đơn thu hộ đã nhập.

---

## 6. PROMPT MẪU KHI DÙNG AI AGENT HỖ TRỢ CODE

Khi thành viên mở dự án bằng AI IDE/Agent, hãy gửi câu prompt ngắn sau để Agent tuân thủ đúng cấu trúc nhóm và không đụng vào file của người khác:

> *"Hãy đọc kỹ file `docs/TEAM_GUIDE.md`. Tôi là **TV[X]** phụ trách module **`[tên_module]`**. Hãy giúp tôi triển khai đầy đủ Backend (`modules/[tên_module]/`) và Frontend (`pages/[tên_module]/`) theo đúng đặc tả trong `docs/TEAM_GUIDE.md`. Tuân thủ nghiêm quy tắc không sửa các file dùng chung ngoài vùng comment của TV[X] trong `repository/`."*
