import { Link } from 'react-router-dom';
import { BookOpen, ClipboardList, Compass, FlaskConical, ShieldCheck, Zap } from 'lucide-react';

const STEPS = [
  {
    icon: FlaskConical,
    title: '1. Thực hành trong Phòng thí nghiệm 3D',
    desc: 'Chọn một trong 3 phân môn Vật lí, Hóa học hoặc Sinh học (Lớp 6–9). Giữ chuột trái để xoay 360°, cuộn để phóng to/thu nhỏ, kéo thanh trượt bên phải để thay đổi lực, góc tới, hiệu điện thế, pH, nhịp tim hoặc tháo xoắn DNA theo thời gian thực.',
    cta: { to: '/lab/khtn9-ly-dinh-luat-ohm', label: 'Mở thử thí nghiệm Định luật Ohm 3D' }
  },
  {
    icon: BookOpen,
    title: '2. Ôn tập với Bài giảng & Trắc nghiệm',
    desc: 'Mỗi bài đều có kịch bản phân cảnh theo mốc thời gian và bộ câu hỏi trắc nghiệm có giải thích chi tiết bằng công thức chuẩn KaTeX. Điểm cao nhất tự động lưu trên máy của bạn.',
    cta: { to: '/quiz', label: 'Đi tới kho Trắc nghiệm' }
  },
  {
    icon: Compass,
    title: '3. Tổ chức thi đua trên lớp với Quần đảo Khoa học',
    desc: 'Chọn 1 trong 12 hòn đảo chủ đề, bấm đồng hồ đếm ngược 30 giây cho 2 đội học sinh viết đáp án lên bảng, cộng điểm trực tiếp kèm nhạc nền & hiệu ứng âm thanh tổng hợp ngay trên trình duyệt.',
    cta: { to: '/island', label: 'Khám phá 12 hòn đảo' }
  },
  {
    icon: ClipboardList,
    title: '4. Giao bài, Chụp ảnh 3D & Xuất báo cáo Word (.docx)',
    desc: 'Dùng nút chuyển nhanh Học sinh / Giáo viên trên thanh tiêu đề để thử toàn bộ quy trình: tạo lớp học, giao bài 3D, làm bài trên giao diện chia đôi màn hình, chụp ảnh JPEG 3D trực tiếp từ WebGL và xuất tệp Word (.docx).',
    cta: { to: '/assignments', label: 'Mở không gian Bài tập' }
  }
];

const HARDENING_NOTES = [
  'Code-splitting theo route & phân môn 3D — giảm tối đa dung lượng JS tải lần đầu.',
  'Giải phóng sạch BufferGeometry, Material và Texture khi đổi cảnh 3D — chống rò rỉ VRAM.',
  'Chụp ảnh 3D on-demand định dạng JPEG (~50–90 KB) thay vì PNG nặng gây mất ảnh khi nộp bài.',
  'URL routing đầy đủ cho phép chia sẻ link trực tiếp từng bài thí nghiệm 3D và hỗ trợ nút Back.',
  'Firestore Security Rules chuẩn hóa chống leo thang đặc quyền giáo viên, chống tự chấm điểm và chống lộ PII.',
  'Endpoint /api/ai-chat giới hạn tần suất (rate limit), giới hạn độ dài và tra cứu ngữ cảnh bài học phía server.'
];

export default function GuidePage() {
  return (
    <div className="h-full overflow-y-auto px-4 py-7 sm:px-6 lab-scroll">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Hướng dẫn sử dụng KhoaHoc3D THCS</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Nền tảng học tập Khoa học tự nhiên 3D trực quan dành cho giáo viên và học sinh THCS (Lớp 6, 7, 8, 9).
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {STEPS.map(({ icon: Icon, title, desc, cta }) => (
            <section key={title} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-sky-400">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-3 text-base font-extrabold text-slate-900">{title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{desc}</p>
              </div>
              <Link
                to={cta.to}
                className="mt-4 inline-flex text-xs font-bold text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                {cta.label} →
              </Link>
            </section>
          ))}
        </div>

        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
          <div className="flex items-center gap-2 text-emerald-900">
            <ShieldCheck className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider">
              Kiến trúc bảo mật & Tối ưu hiệu năng đã tích hợp sẵn
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-xs font-medium text-emerald-950">
            {HARDENING_NOTES.map((n) => (
              <li key={n} className="flex items-start gap-2">
                <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                <span>{n}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
