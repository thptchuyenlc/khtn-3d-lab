import { useDeferredValue, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Atom,
  BookOpen,
  ClipboardList,
  Compass,
  Dna,
  Download,
  FlaskConical,
  Search,
  ShieldCheck
} from 'lucide-react';
import { EXPERIMENTS_INDEX, SUBJECT_META } from '../data/experimentsIndex';
import type { GradeLevel, SubjectId } from '../types/science';
import { SafeMath } from '../components/SafeMath';

const SUBJECT_ICONS: Record<SubjectId, typeof Atom> = {
  physics: Atom,
  chemistry: FlaskConical,
  biology: Dna
};

function preloadSubject3D(subject: SubjectId): void {
  if (subject === 'physics') void import('../three/scenes/physicsScenes');
  else if (subject === 'chemistry') void import('../three/scenes/chemistryScenes');
  else void import('../three/scenes/biologyScenes');
}

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const subjectParam = (searchParams.get('subject') as SubjectId | 'all' | null) ?? 'all';
  const gradeParam = searchParams.get('grade') ?? 'all';
  const query = searchParams.get('q') ?? '';
  const deferredQuery = useDeferredValue(query);

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return EXPERIMENTS_INDEX.filter((item) => {
      if (subjectParam !== 'all' && item.subject !== subjectParam) return false;
      if (gradeParam !== 'all' && String(item.grade) !== gradeParam) return false;
      if (q) {
        const hay = `${item.lessonCode} ${item.title} ${item.subtitle} ${item.tags.join(' ')} lop ${item.grade}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [subjectParam, gradeParam, deferredQuery]);

  const counts = useMemo(
    () => ({
      physics: EXPERIMENTS_INDEX.filter((e) => e.subject === 'physics').length,
      chemistry: EXPERIMENTS_INDEX.filter((e) => e.subject === 'chemistry').length,
      biology: EXPERIMENTS_INDEX.filter((e) => e.subject === 'biology').length
    }),
    []
  );

  return (
    <div className="h-full overflow-y-auto lab-scroll">
      {/* Architectural Scientific Hero */}
      <section className="lab-grid-bg border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-bold text-slate-700">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span>Chương trình GDPT 2018 · Đủ 3 phân môn KHTN Lớp 6 – 9</span>
              </div>
              <h1 className="mt-3 text-balance text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Phòng thí nghiệm Khoa học tự nhiên 3D tương tác trực tiếp
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                Xoay 360°, tùy chỉnh tham số lực, mạch điện, nhiệt độ, pH và mô hình tế bào – DNA theo thời gian thực.
                Tích hợp Gia sư AI, Trắc nghiệm ôn tập, Quần đảo Khoa học và Giao bài xuất báo cáo Word (.docx).
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/quiz"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <BookOpen className="h-4 w-4 text-blue-700" aria-hidden="true" />
                <span>Làm trắc nghiệm</span>
              </Link>
              <Link
                to="/island"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <Compass className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>Quần đảo Khoa học</span>
              </Link>
              <Link
                to="/assignments"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <ClipboardList className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>Giao & Nộp bài 3D</span>
              </Link>
              {!window.khoahocDesktop?.isDesktop && (
                <a
                  href="https://github.com/thptchuyenlc/khtn-3d-lab/releases/latest"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 text-xs font-bold text-blue-800 transition-colors hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <Download className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  <span>Tải App Windows (.exe)</span>
                </a>
              )}
            </div>
          </div>

          {/* 3 Subject Cards */}
          <div className="mt-7 grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {(['physics', 'chemistry', 'biology'] as SubjectId[]).map((sub) => {
              const meta = SUBJECT_META[sub];
              const Icon = SUBJECT_ICONS[sub];
              const active = subjectParam === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onMouseEnter={() => preloadSubject3D(sub)}
                  onFocus={() => preloadSubject3D(sub)}
                  onClick={() => setFilter('subject', active ? 'all' : sub)}
                  className={`group flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-[transform,border-color,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white shadow-md'
                      : 'border-slate-200 bg-white text-slate-900'
                  }`}
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                      active ? 'border-white/20 bg-white/10 text-white' : meta.badgeCls
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-extrabold">{meta.label}</h2>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                          active ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {counts[sub]} bài 3D
                      </span>
                    </div>
                    <p className={`mt-1 text-xs leading-relaxed ${active ? 'text-slate-300' : 'text-slate-600'}`}>
                      {meta.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Filter Bar & Experiment Grid */}
      <section className="mx-auto max-w-[1280px] px-4 py-7 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Lọc theo khối lớp">
            {(['all', '6', '7', '8', '9'] as const).map((g) => {
              const active = gradeParam === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setFilter('grade', g)}
                  className={`min-h-[36px] rounded-xl border px-3.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {g === 'all' ? 'Tất cả khối (6–9)' : `Lớp ${g}`}
                </button>
              );
            })}
            {subjectParam !== 'all' && (
              <button
                type="button"
                onClick={() => setFilter('subject', 'all')}
                className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-100 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                Bỏ lọc môn ({SUBJECT_META[subjectParam].label})
              </button>
            )}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setFilter('q', e.target.value)}
              placeholder="Tìm bài thí nghiệm, định luật…"
              aria-label="Tìm bài thí nghiệm 3D"
              className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-sm font-bold text-slate-700">Không tìm thấy thí nghiệm phù hợp bộ lọc.</p>
            <button
              type="button"
              onClick={() => setSearchParams({}, { replace: true })}
              className="mt-3 inline-flex min-h-[38px] items-center rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800"
            >
              Xem toàn bộ 16 bài thí nghiệm 3D
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((exp) => {
              const sm = SUBJECT_META[exp.subject];
              return (
                <Link
                  key={exp.id}
                  to={`/lab/${exp.id}`}
                  onMouseEnter={() => preloadSubject3D(exp.subject)}
                  className={`list-virtual-item group flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-sm transition-[transform,border-color,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${sm.ringCls}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex rounded-lg border px-2 py-0.5 text-[11px] font-bold ${sm.badgeCls}`}>
                        {sm.label} · Lớp {exp.grade}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-slate-400">{exp.lessonCode}</span>
                    </div>

                    <h3 className="mt-3 text-sm font-extrabold leading-snug text-slate-900 group-hover:text-blue-700">
                      {exp.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">{exp.subtitle}</p>

                    <div className="mt-3 overflow-x-auto rounded-xl border border-slate-100 bg-slate-50 px-2.5 py-2 text-center text-[11.5px] text-slate-800">
                      <SafeMath tex={exp.highlightFormula} />
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <div className="flex flex-wrap gap-1">
                      {exp.tags.slice(0, 2).map((tag) => (
                        <span key={tag} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          {tag}
                        </span>
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-700">
                      Mở 3D
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
