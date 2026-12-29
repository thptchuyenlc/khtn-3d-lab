# KhoaHoc3D THCS — Phòng thí nghiệm Khoa học tự nhiên 3D

Nền tảng học tập và phòng thí nghiệm 3D tương tác môn **Khoa học tự nhiên THCS (Lớp 6, 7, 8, 9)** cho đủ 3 phân môn **Vật lí, Hóa học, Sinh học**, được xây dựng mới với kiến trúc tối ưu hiệu năng và tăng cường bảo mật ngay từ đầu.

## Tính năng chính
- **16 mô phỏng thí nghiệm 3D thời gian thực (Three.js WebGL2):**
  - **Vật lí (6 bài):** Biến dạng lò xo (L6), Phản xạ ánh sáng (L7), Lực đẩy Archimedes (L8), Đòn bẩy & Moment lực (L8), Tán sắc ánh sáng qua Lăng kính (L9), Định luật Ohm & Biến trở (L9).
  - **Hóa học (5 bài):** Sự chuyển thể của nước (L6), Nguyên tử Rutherford–Bohr (L7), Bảo toàn khối lượng BaSO₄ (L8), Thang pH (L8), Dãy hoạt động kim loại Zn/Fe/Cu (L9).
  - **Sinh học (5 bài):** Tế bào Thực vật & Động vật (L6), Quang hợp lá cây (L7), Tim & Tuần hoàn máu (L8), Hệ hô hấp & Cơ hoành (L8), Cấu trúc xoắn kép & Nhân đôi DNA (L9).
- **Bài giảng phân cảnh minh họa** có timeline tự chạy và mở thẳng sang 3D.
- **Trắc nghiệm ôn tập** (`/data/quiz-bank.json`) hiển thị công thức KaTeX an toàn + lưu điểm cao nhất.
- **Quần đảo Khoa học (12 hòn đảo):** thi đua 2 đội trên lớp với đồng hồ đếm ngược 30s/10s và bộ tổng hợp nhạc nền/SFX bằng Web Audio API.
- **Lớp học, Giao bài & Chấm điểm 3D:** làm bài chia đôi màn hình, chụp ảnh 3D JPEG trực tiếp, xuất báo cáo Word (`.docx`), hoạt động với **máy chủ tự vận hành Node.js + SQLite nội bộ** (đăng nhập `HttpOnly` cookie, lưu bài và ảnh thật trên máy chủ) hoặc fallback Chế độ Demo cục bộ khi deploy tĩnh.
- **Gia sư AI tích hợp** (`/api/ai-chat`) với rate-limit, tra cứu ngữ cảnh bài học phía server và fallback cục bộ khi chưa cấu hình API key.

## Ứng dụng Desktop Windows (`.exe` độc lập — Offline & Lớp học LAN)
Ứng dụng được đóng gói bằng **Electron** tích hợp sẵn **Node.js 24 + `node:sqlite`** bên trong file `.exe` (mang sang máy tính Windows khác chạy offline ngay không cần cài Node.js):
- **Bảng điều khiển LAN & Mã QR ngay trong thanh tiêu đề:** bật/tắt chia sẻ Wi-Fi LAN cho học sinh trong lớp, tự tạo mã QR offline để học sinh quét vào ngay.
- **Chạy nền System Tray:** khi chế độ LAN đang bật, bấm `X` đóng cửa sổ sẽ tự thu nhỏ xuống khay hệ thống để không ngắt kết nối của học sinh; nhấp chuột phải biểu tượng ở khay hệ thống để sao lưu SQLite hoặc thoát hoàn toàn.
- **Cập nhật 2 tầng chỉ tải phần mới ([UPDATE_GUIDE.md](./UPDATE_GUIDE.md)):**
  - *Tầng 1 (Delta ký số Ed25519 + SHA-256):* máy con chỉ tải đúng tệp đổi hash (~20–500 KB) từ GitHub hoặc thẳng máy chủ LAN (`/updates/`), tự rollback nếu lỗi.
  - *Tầng 2 (`.blockmap` Differential):* khi nâng cấp vỏ Electron, bản Setup `.exe` chỉ tải các block byte thay đổi từ GitHub Releases.
- **Lệnh chạy thử, đóng gói `.exe` & phát hành Delta:**
  ```bash
  npm run desktop:dev            # Chạy ứng dụng Desktop ở chế độ phát triển
  npm run desktop:build          # Đóng gói release/KhoaHoc3D-THCS-Setup-*.exe và Portable .exe
  npm run release:delta          # Đóng gói bản vá Delta nội bộ cho máy chủ LAN (/updates/)
  npm run release:publish-delta  # Đóng gói & đẩy bản vá Delta lên nhánh GitHub "updates"
  ```

## Tự dựng máy chủ trên máy tính Windows (LAN + Cloudflare Tunnel)
Xem hướng dẫn chi tiết tại [SELF_HOSTING.md](./SELF_HOSTING.md):
- **Chạy mạng LAN / Wi-Fi lớp học:** nhấp đúp `start-lan-server.bat` hoặc chạy `npm start` (mặc định cổng `3800`).
- **Mở truy cập HTTPS từ nhà qua Cloudflare Tunnel:** nhấp đúp `start-public-tunnel.bat` (yêu cầu `cloudflared`).
- **Sao lưu CSDL SQLite & ảnh học sinh an toàn:** nhấp đúp `backup-db.bat` hoặc chạy `npm run backup`.

## Chạy phát triển cục bộ
```bash
npm install
# Cửa sổ 1: chạy backend SQLite tại cổng 3800
npm run server
# Cửa sổ 2: chạy Vite dev server (tự proxy /api sang cổng 3800)
npm run dev
```

## Build & chạy production trên máy chủ nội bộ
```bash
npm run build
npm run server
```

## Cấu hình môi trường (`.env`)
Sao chép `.env.example` thành `.env`:
- `PORT`, `HOST`, `DATA_DIR`, `SESSION_DAYS`: cấu hình máy chủ Node.js + SQLite nội bộ.
- `TEACHER_INVITE_CODE`: mã mời đăng ký tài khoản Giáo viên xác thực phía server (mặc định `GV-KHTN2026`, cần đổi trước khi mở công khai).
- `OPENROUTER_API_KEY`: khóa API phía server cho `/api/ai-chat` (tùy chọn; thiếu khóa sẽ dùng chế độ fallback cục bộ).
- `VITE_FIREBASE_*`: tùy chọn nếu chỉ muốn triển khai tĩnh kèm Firebase Auth + Firestore (`firestore.rules`).
