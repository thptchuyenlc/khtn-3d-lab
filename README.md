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
- **Lớp học, Giao bài & Chấm điểm 3D:** làm bài chia đôi màn hình, chụp ảnh 3D JPEG trực tiếp, xuất báo cáo Word (`.docx`), hoạt động ngay ở Chế độ Demo cục bộ hoặc kết nối Firebase Auth + Cloud Firestore.
- **Gia sư AI tích hợp** (`/api/ai-chat`) với rate-limit, tra cứu ngữ cảnh bài học phía server và fallback cục bộ khi chưa cấu hình API key.

## Chạy cục bộ
```bash
npm install
npm run dev
```

## Build kiểm thử production
```bash
npm run build
npm run preview
```

## Cấu hình triển khai (Vercel + Firebase + OpenRouter)
Sao chép `.env.example` thành `.env` (hoặc cấu hình Environment Variables trên Vercel):
- `OPENROUTER_API_KEY`: khóa API phía server cho `/api/ai-chat` (tùy chọn; thiếu khóa sẽ dùng chế độ fallback cục bộ).
- `VITE_FIREBASE_*`: cấu hình Firebase Auth + Firestore (tùy chọn; thiếu cấu hình ứng dụng chạy ở Chế độ Demo cục bộ).
- Triển khai rules bảo mật tại `firestore.rules` lên dự án Firebase trước khi mở công khai.
