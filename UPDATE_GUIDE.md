# Hướng dẫn phát hành & Cập nhật phiên bản mới (Chỉ tải phần thay đổi)

**KhoaHoc3D THCS Desktop** sử dụng hệ thống cập nhật **2 tầng kết hợp (Dual-Tier Delta Updater)** giúp các máy con **không bao giờ phải tải lại toàn bộ bộ cài ~117 MB** và **không bao giờ mất dữ liệu SQLite (`khoahoc3d.db`)**.

---

## Tổng quan 2 tầng cập nhật

| Tình huống cập nhật | Dùng tầng nào? | Dung lượng máy con tải | Cách phát hành |
|---|---|---|---|
| Thêm/sửa thí nghiệm 3D, câu hỏi trắc nghiệm, giao diện, API, SQLite migration *(95% các lần cập nhật)* | **Tầng 1 — Delta từng tệp (Ed25519 + SHA-256 + gzip)** | **~20 KB – 500 KB** (chỉ tải đúng tệp đổi hash) | `npm run release:publish-delta` (GitHub) hoặc `npm run release:delta` (LAN) |
| Nâng cấp phiên bản Electron/Chromium hoặc sửa `electron/main.mjs` *(1–2 lần/năm)* | **Tầng 2 — Nhân `.exe` Differential (`.blockmap`)** | **~3 – 6 MB** (chỉ tải các block byte thay đổi) | `npm run desktop:build` → đăng lên GitHub Releases |

---

## Quan trọng: Bảo vệ khóa bí mật ký số (`keys/update-private.pem`)
- Khóa công khai đã được nhúng sẵn trong [electron/updatePublicKey.mjs](./electron/updatePublicKey.mjs) và đóng gói bên trong mọi file `.exe`.
- Khóa bí mật nằm tại **`keys/update-private.pem`** (đã được loại trừ khỏi Git).
- **Hãy sao lưu file `keys/update-private.pem` vào USB hoặc nơi lưu trữ an toàn!** Chỉ máy có khóa bí mật này mới ký được bản cập nhật hợp lệ cho các máy con đã cài đặt.

---

## Quy trình A: Cập nhật nội dung 3D / Giao diện / API (Tầng 1 — Siêu nhẹ ~vài chục KB)

### Bước 1 — Tăng số phiên bản (hoặc truyền `--version`)
Mở `package.json`, tăng `"version"` (ví dụ `1.0.0` → `1.0.1`), hoặc truyền trực tiếp qua tham số `--version=1.0.1`.

### Bước 2 — Phát hành bản Delta

#### Cách 2A: Phát hành qua Internet (GitHub — miễn phí, mọi máy ở nhà hay trường đều nhận được)
```powershell
npm run release:publish-delta -- --version=1.0.1 --notes="Bo sung 20 cau trac nghiem Vat li 9"
```
Lệnh này tự động:
1. Build frontend production (`dist/`).
2. Tính SHA-256 cho mọi tệp trong `dist/` và `server/`, chỉ nén gzip các blob mới vào `updates-publish/blobs/`.
3. Ký số `updates-publish/delta-manifest.json` bằng `keys/update-private.pem` (Ed25519).
4. Đẩy duy nhất các blob mới và manifest lên nhánh **`updates`** trên GitHub (không đụng nhánh `main`).

#### Cách 2B: Phát hành trong mạng LAN nội bộ (không cần Internet)
Trên máy chủ chính đang chạy KhoaHoc3D THCS:
```powershell
npm run release:delta -- --version=1.0.1 --notes="Cap nhat noi bo phong tin hoc"
```
Máy chủ nội bộ tự động phục vụ bản cập nhật tại:
- `http://<IP-LAN-may-chu>:3800/updates/delta-manifest.json`
- `http://<IP-LAN-may-chu>:3800/updates/blobs/<sha256>.gz`

### Bước 3 — Cập nhật trên các máy con (học sinh / giáo viên)
1. Mở app Desktop **KhoaHoc3D THCS** → bấm nút **`LAN: Bật`** (hoặc **`Offline`**) ở thanh trên cùng → chọn tab **`Cập nhật Delta & .exe`** *(hoặc nhấp chuột phải biểu tượng ở khay hệ thống → **Kiểm tra cập nhật...**)*.
2. Chọn nguồn cập nhật (**GitHub** hoặc nhập `http://<IP-may-chu>:3800/updates` nếu cập nhật qua LAN).
3. Bấm **Kiểm tra cập nhật ngay** → App hiện chính xác số tệp thay đổi và % băng thông tiết kiệm → bấm **Tải phần mới** → **Khởi động lại ngay** (mất ~2 giây).
4. Nếu có bất kỳ sự cố nào khi khởi động bản mới (2 lần lỗi liên tiếp), app **tự động rollback** về bản gốc trong `.exe` mà không mất dữ liệu SQLite.

---

## Quy trình phát hành KÉP 1 lệnh (Cho cả Người cũ lẫn Người mới)

Khi muốn ra một mốc phiên bản mới (ví dụ `1.0.2` hoặc `1.1.0`) để **máy cũ chỉ tải Delta ~KB** đồng thời **người dùng mới có ngay bộ cài `.exe` mới nhất**, chạy duy nhất 1 lệnh:

```powershell
npm run release:all -- --version=1.0.2 --notes="Mô tả nội dung phiên bản mới"
```

Lệnh này tự động thực hiện trọn gói:
1. Cập nhật `"version"` trong `package.json` và build `dist/`.
2. Ký Ed25519 và đẩy phần Delta mới (~KB) lên nhánh `updates` của GitHub.
3. Đẩy tag `v1.0.2` lên GitHub → **GitHub Actions (`.github/workflows/release-desktop.yml`)** tự động build trên máy chủ Windows của GitHub và đăng đủ 4 tệp (`Setup.exe`, `.blockmap`, `latest.yml`, `Portable.exe`) lên đường link cố định:
   - **Link tải luôn trỏ bản mới nhất cho người dùng mới:** `https://github.com/thptchuyenlc/khtn-3d-lab/releases/latest`

*(Nếu muốn phát hành bộ cài cục bộ trong mạng LAN nội bộ sau `npm run desktop:build`, chạy thêm `npm run release:sync-lan` để đồng bộ file `.exe` vào `/updates/`).*

---

## Quy trình B: Cập nhật vỏ Desktop `.exe` (Tầng 2 — Differential `.blockmap`)

Chỉ cần làm khi bạn nâng cấp phiên bản Electron hoặc sửa file trong thư mục `electron/`:

1. Tăng `"version"` trong `package.json` (ví dụ `1.0.0` → `1.1.0`).
2. Đóng gói lại bộ cài Windows:
   ```powershell
   npm run desktop:build
   ```
3. Mở trang **GitHub Releases** của repo (`https://github.com/thptchuyenlc/khtn-3d-lab/releases/new`), tạo tag `v1.1.0` và tải lên **đủ 4 tệp** từ thư mục `release/`:
   - `latest.yml`
   - `KhoaHoc3D-THCS-Setup-1.1.0.exe`
   - `KhoaHoc3D-THCS-Setup-1.1.0.exe.blockmap` *(bắt buộc để máy con chỉ tải block khác biệt!)*
   - `KhoaHoc3D-THCS-Portable-1.1.0.exe` *(cho người dùng bản Portable)*
4. Các máy con đã cài bản **Setup** bấm **Kiểm tra cập nhật** sẽ chỉ tải phần block lệch (~3–6 MB) thay vì tải lại toàn bộ 117 MB.

---

## Quy trình C: Cập nhật cho Máy chủ chính (Web/LAN/Cloudflare)
1. Sao lưu trước khi cập nhật: nhấp đúp `backup-db.bat` (hoặc `npm run backup`).
2. Kéo mã mới và build:
   ```powershell
   git pull
   npm install
   npm run build
   ```
3. Khởi động lại máy chủ (`start-lan-server.bat` hoặc `start-named-tunnel.bat`).
   - Dữ liệu `data/khoahoc3d.db`, ảnh 3D `data/uploads/` và `.env` được bảo toàn nguyên vẹn.
   - Khi nâng cấp có thay đổi bảng SQLite (`SCHEMA_VERSION` trong `server/db.mjs`), máy chủ tự động sao lưu vào `data/pre-migration-backups/` trước khi chạy migration.
