# Hướng dẫn tự dựng máy chủ KhoaHoc3D THCS trên máy tính Windows

Tài liệu này hướng dẫn cách biến chính máy tính Windows của bạn thành máy chủ chạy **KhoaHoc3D THCS** với cơ sở dữ liệu **SQLite nội bộ** (`node:sqlite` có sẵn trong Node.js 24, không cần cài Docker, MySQL hay Visual Studio Build Tools), hỗ trợ đồng thời:
1. **Mạng LAN / Wi-Fi lớp học** (tốc độ cực nhanh, hoạt động cả khi mất Internet).
2. **Truy cập công khai HTTPS qua Internet** bằng **Cloudflare Tunnel** (không cần mở port router, không cần IP tĩnh, không lộ IP nhà).

---

## 1. Yêu cầu môi trường
- **Node.js 22.5+ hoặc 24 LTS** (máy hiện tại đã có `Node v24`).
- **Cloudflare Tunnel (`cloudflared`)** — chỉ cần nếu muốn mở truy cập qua Internet (máy hiện tại đã cài sẵn `cloudflared`). Nếu cài trên máy khác:
  ```powershell
  winget install --id Cloudflare.cloudflared
  ```

---

## 2. Cấu hình bảo mật lần đầu (`.env`)
Sao chép file `.env.example` thành `.env` ở thư mục gốc dự án rồi chỉnh các giá trị sau:

```env
PORT=3800
HOST=0.0.0.0
DATA_DIR=data
SESSION_DAYS=14

# QUAN TRỌNG: Đổi mã mời giáo viên trước khi cho học sinh đăng ký
TEACHER_INVITE_CODE=MA-BI-MAT-CUA-TRUONG

# Tùy chọn: khóa OpenRouter cho Gia sư AI (để trống vẫn dùng Gia sư offline)
OPENROUTER_API_KEY=
OPENROUTER_MODEL=deepseek/deepseek-chat-v3-0324
```

### Tài khoản mẫu khởi tạo lần đầu
Khi chạy lần đầu với thư mục `data/` còn trống, máy chủ tự tạo dữ liệu mẫu để kiểm thử ngay:
- **Giáo viên:** `giaovien` / `GiaoVien@123` (lớp mẫu `9A`, mã lớp `KHTN9A`)
- **Học sinh:** `hocsinh` / `HocSinh@123`

> **Lưu ý bảo mật:** Trước khi mở ra Internet qua Cloudflare Tunnel, hãy đổi `TEACHER_INVITE_CODE` trong `.env` và đăng ký tài khoản giáo viên riêng (hoặc đổi mật khẩu tài khoản mẫu).

---

## 3. Cách 1: Chạy cho lớp học qua mạng LAN / Wi-Fi (1-Click)
1. Nhấp đúp file **`start-lan-server.bat`** (hoặc chạy `npm start` trong PowerShell).
2. Màn hình console sẽ in ra hai địa chỉ:
   - Truy cập trên máy chủ: `http://127.0.0.1:3800`
   - Truy cập từ điện thoại/máy tính bảng/laptop học sinh cùng Wi-Fi: `http://<IP-LAN-cua-may>:3800`
3. **Nếu máy khác trong cùng Wi-Fi chưa truy cập được**, mở PowerShell bằng quyền **Administrator** và chạy 1 lệnh sau để mở cổng `3800` trên Windows Firewall cho mạng nội bộ:
   ```powershell
   New-NetFirewallRule -DisplayName "KhoaHoc3D THCS LAN (TCP 3800)" -Direction Inbound -Protocol TCP -LocalPort 3800 -Profile Private -Action Allow
   ```
   *(Lưu ý: kiểm tra mạng Wi-Fi của Windows đang đặt là **Private / Riêng tư** trong Windows Settings → Network & Internet).*

---

## 4. Cách 2: Mở truy cập HTTPS từ nhà cho học sinh (Cloudflare Tunnel)

### 4A. Dùng ngay không cần mua tên miền (Quick Tunnel — 1-Click)
1. Nhấp đúp file **`start-public-tunnel.bat`**.
2. Script tự kiểm tra/khởi động máy chủ ở cổng `3800` và mở đường hầm HTTPS Cloudflare.
3. Sau vài giây, cửa sổ sẽ hiện một đường link dạng:
   ```text
   https://ten-ngau-nhien.trycloudflare.com
   ```
4. Gửi đường link này cho học sinh. Khi tắt cửa sổ `cloudflared` (hoặc nhấn `Ctrl+C`), link sẽ ngừng hoạt động.

### 4B. Dùng tên miền cố định lâu dài (Named Tunnel — miễn phí với tên miền của bạn trên Cloudflare)
Nếu bạn đã có tên miền quản lý DNS trên Cloudflare (ví dụ `lab.truongthcs.edu.vn`), chạy một lần trong PowerShell:

```powershell
# 1. Đăng nhập tài khoản Cloudflare
cloudflared tunnel login

# 2. Tạo tunnel cố định
cloudflared tunnel create khoahoc3d

# 3. Gắn tên miền phụ vào tunnel
cloudflared tunnel route dns khoahoc3d lab.truongthcs.edu.vn
```

Sau đó tạo file `%USERPROFILE%\.cloudflared\config.yml`:
```yaml
tunnel: khoahoc3d
credentials-file: C:\Users\<TenUser>\.cloudflared\<TUNNEL-ID>.json

ingress:
  - hostname: lab.truongthcs.edu.vn
    service: http://127.0.0.1:3800
  - service: http_status:404
```

Chạy đường hầm cố định:
```powershell
cloudflared tunnel run khoahoc3d
```
*(Có thể cài làm Windows Service chạy ngầm tự khởi động cùng Windows bằng `cloudflared service install` trong PowerShell Administrator).*

---

## 5. Sao lưu & Khôi phục dữ liệu
Toàn bộ tài khoản, lớp học, bài giao, điểm số và ảnh thí nghiệm 3D của học sinh nằm gọn trong thư mục **`data/`**:
- `data/khoahoc3d.db`: cơ sở dữ liệu SQLite (chế độ WAL).
- `data/uploads/`: ảnh chụp 3D học sinh nộp bài (chỉ giáo viên của lớp hoặc chính học sinh đó mới xem được).

### Sao lưu an toàn (chạy được ngay cả khi máy chủ đang hoạt động)
- Nhấp đúp **`backup-db.bat`** (hoặc chạy `npm run backup`).
- Script sử dụng `VACUUM INTO` của SQLite để tạo bản chụp nhất quán tại `backups/backup_YYYYMMDD_HHMMSS/` cùng toàn bộ thư mục `uploads/`.

### Khôi phục từ bản sao lưu
1. Dừng máy chủ (`Ctrl+C`).
2. Xóa các file `data/khoahoc3d.db-wal` và `data/khoahoc3d.db-shm` (nếu có).
3. Chép đè `khoahoc3d.db` và thư mục `uploads/` từ thư mục `backups/backup_.../` vào `data/`.
4. Chạy lại `start-lan-server.bat`.

---

## 6. Phiên bản Ứng dụng Desktop Windows (`.exe` độc lập)
Ngoài việc chạy qua script `.bat`, bạn có thể chạy hoặc cài đặt trực tiếp bản **Desktop App** đóng gói bằng Electron (tích hợp sẵn Node.js + SQLite bên trong, không cần cài Node.js trên máy đích):
- **Đóng gói lại `.exe` sau khi chỉnh sửa mã nguồn:**
  ```powershell
  npm run desktop:build
  ```
  Kết quả nằm trong thư mục `release/`:
  - `KhoaHoc3D-THCS-Setup-1.0.0.exe`: bộ cài đặt Windows (tạo shortcut ngoài Desktop & Start Menu).
  - `KhoaHoc3D-THCS-Portable-1.0.0.exe`: bản chạy ngay 1 file duy nhất (copy sang USB / máy phòng tin học dùng ngay).
- **Vị trí dữ liệu của bản `.exe`:** tự động lưu bền vững tại `%APPDATA%\KhoaHoc3D THCS\` (`data/khoahoc3d.db`, `data/uploads/`, `.env`, `backups/`), có thể mở nhanh bằng nút **Thư mục dữ liệu** hoặc biểu tượng ở khay hệ thống (**System Tray**).
- **Chế độ LAN + Mã QR:** bấm nút **`LAN: Bật`** trên thanh tiêu đề để bật/tắt chia sẻ Wi-Fi cho lớp học và hiển thị mã QR cho học sinh quét trực tiếp.

---

## 7. Xây dựng lại giao diện sau khi chỉnh sửa mã nguồn
Nếu bạn chỉnh sửa mã nguồn React/TypeScript trong `src/`, chạy:
```powershell
npm run build
```
rồi khởi động lại `start-lan-server.bat` để máy chủ phục vụ bản build mới nhất trong `dist/`.
