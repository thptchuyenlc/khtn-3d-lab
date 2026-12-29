import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BookOpen, ChevronLeft, PanelRightClose, PanelRightOpen, PlaySquare } from 'lucide-react';
import { EXPERIMENTS_INDEX, SUBJECT_META } from '../data/experimentsIndex';
import type { ExperimentDetail, GradeLevel, LabTelemetry, StepId, SubjectId } from '../types/science';
import { LabViewport3D, type LabViewportHandle } from '../components/LabViewport3D';
import { Modal } from '../components/Modal';
import { SafeInlineText, SafeMath } from '../components/SafeMath';
import { ErrorBoundary } from '../components/ErrorBoundary';

const AiTutorWidget = lazy(() => import('../components/AiTutorWidget'));

export default function LabPage() {
  const { experimentId } = useParams();
  const navigate = useNavigate();
  const activeId = experimentId && EXPERIMENTS_INDEX.some((e) => e.id === experimentId)
    ? experimentId
    : EXPERIMENTS_INDEX[0].id;

  const viewportRef = useRef<LabViewportHandle>(null);
  const [detail, setDetail] = useState<ExperimentDetail | null>(null);
  const [telemetry, setTelemetry] = useState<LabTelemetry | null>(null);
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [subFilter, setSubFilter] = useState<SubjectId | 'all'>('all');
  const [gradeFilter, setGradeFilter] = useState<GradeLevel | 'all'>('all');

  // Lazy-load rich lesson details chunk on demand
  useEffect(() => {
    let alive = true;
    import('../data/experimentDetails').then((mod) => {
      if (alive) setDetail(mod.getExperimentDetail(activeId));
    });
    return () => {
      alive = false;
    };
  }, [activeId]);

  const filteredList = EXPERIMENTS_INDEX.filter((e) => {
    if (subFilter !== 'all' && e.subject !== subFilter) return false;
    if (gradeFilter !== 'all' && e.grade !== gradeFilter) return false;
    return true;
  });

  const handleJump = (step: StepId) => {
    viewportRef.current?.jumpToStep(step);
    setLessonModalOpen(false);
  };

  if (!detail) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-950 text-xs font-bold text-slate-300">
        Đang tải thông số bài thí nghiệm…
      </div>
    );
  }

  return (
    <div className="relative flex h-full min-h-0 w-full flex-row overflow-hidden">
      <main className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        {/* Compact Lab Subheader */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-3 py-2 text-white sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              to="/"
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 text-xs font-bold text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Danh mục</span>
            </Link>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold sm:text-sm">
                <span className="text-sky-400">
                  KHTN {detail.grade} · {detail.lessonCode}:
                </span>{' '}
                {detail.title}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLessonModalOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 text-xs font-bold text-slate-100 transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <BookOpen className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span>Bài giảng</span>
            </button>
            <Link
              to={`/videos?lesson=${detail.id}`}
              className="hidden h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 text-xs font-bold text-slate-100 transition-colors hover:bg-slate-700 sm:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <PlaySquare className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span>Kịch bản</span>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label={sidebarOpen ? 'Ẩn danh sách bài' : 'Hiện danh sách bài'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              {sidebarOpen ? (
                <PanelRightClose className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* 3D Canvas Stage */}
        <div className="relative min-h-0 flex-1">
          <ErrorBoundary scopeLabel="mô phỏng 3D WebGL">
            <LabViewport3D
              ref={viewportRef}
              experiment={detail}
              onTelemetry={setTelemetry}
              extraFooterActions={
                <button
                  type="button"
                  onClick={() => setLessonModalOpen(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 px-3 text-xs font-bold text-slate-100 transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <BookOpen className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  <span>Xem số liệu & kết luận</span>
                </button>
              }
            />
          </ErrorBoundary>

          <Suspense fallback={null}>
            <AiTutorWidget experiment={detail} telemetry={telemetry} />
          </Suspense>
        </div>
      </main>

      {/* Collapsible Experiment Switcher Sidebar */}
      {sidebarOpen && (
        <aside className="flex h-full w-[300px] shrink-0 flex-col border-l border-slate-200 bg-white sm:w-[320px]">
          <div className="shrink-0 space-y-2.5 border-b border-slate-200 p-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Kho 16 thí nghiệm 3D
              </h2>
              <span className="font-mono text-[11px] font-bold text-slate-400">{filteredList.length} bài</span>
            </div>

            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  ['all', 'Tất cả'],
                  ['physics', 'Lí'],
                  ['chemistry', 'Hóa'],
                  ['biology', 'Sinh']
                ] as [SubjectId | 'all', string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSubFilter(key)}
                  className={`min-h-[30px] rounded-lg text-[11px] font-bold transition-colors ${
                    subFilter === key
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-5 gap-1">
              {(['all', 6, 7, 8, 9] as (GradeLevel | 'all')[]).map((g) => (
                <button
                  key={String(g)}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`min-h-[28px] rounded-lg text-[11px] font-bold transition-colors ${
                    gradeFilter === g
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {g === 'all' ? 'All' : `L${g}`}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3 lab-scroll">
            {filteredList.map((item) => {
              const active = item.id === detail.id;
              const sm = SUBJECT_META[item.subject];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(`/lab/${item.id}`)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    active
                      ? 'border-blue-600 bg-blue-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${sm.badgeCls}`}>
                      {sm.shortLabel} {item.grade}
                    </span>
                    <span className="font-mono text-[10.5px] font-semibold text-slate-400">{item.lessonCode}</span>
                  </div>
                  <p className="mt-1.5 text-xs font-extrabold text-slate-900">{item.title}</p>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">{item.subtitle}</p>
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* Lesson Detail Modal (Click reading rows to jump straight to 3D step!) */}
      <Modal
        open={lessonModalOpen}
        onClose={() => setLessonModalOpen(false)}
        title={`${detail.lessonCode}: ${detail.title}`}
        subtitle={`Khoa học tự nhiên Lớp ${detail.grade} · ${SUBJECT_META[detail.subject].label}`}
      >
        <div className="space-y-5 text-sm text-slate-800">
          <section>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Tóm tắt thí nghiệm</h3>
            <p className="mt-1.5 leading-relaxed">
              <SafeInlineText text={detail.shortParagraph} />
            </p>
          </section>

          <section className="border-t border-slate-200 pt-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Dụng cụ & mô hình</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">
              {detail.equipment.map((eq, i) => (
                <li key={i}>
                  <SafeInlineText text={eq} />
                </li>
              ))}
            </ul>
          </section>

          <section className="border-t border-slate-200 pt-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Diễn biến & số liệu từng bước
              </h3>
              <span className="text-[11px] font-semibold text-blue-700">Bấm dòng bất kỳ để nhảy 3D</span>
            </div>
            <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Bước</th>
                    <th className="px-3 py-2">Giá trị</th>
                    <th className="px-3 py-2">Hiện tượng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {detail.readings.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => handleJump(r.id)}
                      className="cursor-pointer transition-colors hover:bg-blue-50"
                    >
                      <td className="whitespace-nowrap px-3 py-2.5 font-bold text-slate-900">{r.shortLabel}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono font-bold text-blue-800">{r.valueLabel}</td>
                      <td className="px-3 py-2.5 text-slate-700">
                        <p className="font-semibold text-slate-900">
                          <SafeInlineText text={r.stateLabel} />
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-slate-500">
                          <SafeInlineText text={r.caption} />
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="border-t border-slate-200 pt-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Công thức & Phương trình</h3>
            <div className="mt-2 space-y-2.5">
              {detail.equations.map((eq, i) => (
                <div key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-bold text-slate-600">{eq.label}</p>
                  <div className="mt-1 overflow-x-auto">
                    <SafeMath tex={eq.tex} display />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">Kết luận trọng tâm</h3>
            <p className="mt-1.5 leading-relaxed text-emerald-950">
              <SafeInlineText text={detail.conclusionParagraph} />
            </p>
          </section>
        </div>
      </Modal>
    </div>
  );
}
