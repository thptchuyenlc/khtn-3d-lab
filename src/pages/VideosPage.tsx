import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Pause, Play, RotateCcw, Search } from 'lucide-react';
import { EXPERIMENTS_INDEX, SUBJECT_META } from '../data/experimentsIndex';
import type { ExperimentDetail, GradeLevel, SubjectId } from '../types/science';
import { Modal } from '../components/Modal';
import { SafeInlineText, SafeMath } from '../components/SafeMath';

function SubjectThumb({ subject, lessonCode, grade }: { subject: SubjectId; lessonCode: string; grade: number }) {
  const palette =
    subject === 'physics'
      ? { from: '#0f172a', to: '#1d4ed8', accent: '#38bdf8' }
      : subject === 'chemistry'
        ? { from: '#431407', to: '#c2410c', accent: '#fb923c' }
        : { from: '#064e3b', to: '#047857', accent: '#34d399' };

  return (
    <svg viewBox="0 0 320 180" className="h-full w-full object-cover" aria-hidden="true">
      <defs>
        <linearGradient id={`vid-${subject}-${grade}-${lessonCode}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.from} />
          <stop offset="100%" stopColor={palette.to} />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#vid-${subject}-${grade}-${lessonCode})`} />
      <circle cx="270" cy="40" r="64" fill="#ffffff" opacity="0.06" />
      {subject === 'physics' && (
        <g>
          <ellipse cx="160" cy="95" rx="58" ry="22" transform="rotate(-26 160 95)" stroke={palette.accent} strokeWidth="3" fill="none" />
          <ellipse cx="160" cy="95" rx="58" ry="22" transform="rotate(26 160 95)" stroke="#93c5fd" strokeWidth="3" fill="none" />
          <circle cx="160" cy="95" r="10" fill="#ffffff" />
        </g>
      )}
      {subject === 'chemistry' && (
        <g>
          <path d="M144 42H176V72L204 128C207 134 203 140 196 140H124C117 140 113 134 116 128L144 72V42Z" fill="#ffffff" fillOpacity="0.9" />
          <path d="M132 104H188L198 130C200 134 197 136 193 136H127C123 136 120 134 122 130L132 104Z" fill={palette.accent} />
        </g>
      )}
      {subject === 'biology' && (
        <g>
          <circle cx="160" cy="95" r="42" fill="#dcfce7" fillOpacity="0.92" />
          <circle cx="150" cy="88" r="14" fill="#7c3aed" />
          <ellipse cx="178" cy="104" rx="12" ry="7" fill="#16a34a" />
          <ellipse cx="144" cy="112" rx="10" ry="6" fill="#f97316" />
        </g>
      )}
      <rect x="12" y="12" width="112" height="24" rx="8" fill="#0f172a" fillOpacity="0.7" />
      <text x="68" y="28" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="700" fontFamily="Be Vietnam Pro, sans-serif">
        KHTN {grade} · {lessonCode}
      </text>
    </svg>
  );
}

export default function VideosPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [subject, setSubject] = useState<SubjectId | 'all'>('all');
  const [grade, setGrade] = useState<GradeLevel | 'all'>('all');
  const [query, setQuery] = useState('');
  const deferredQ = useDeferredValue(query);

  const [activeDetail, setActiveDetail] = useState<ExperimentDetail | null>(null);
  const [beatIdx, setBeatIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const lessonParam = searchParams.get('lesson');

  useEffect(() => {
    if (!lessonParam) {
      setActiveDetail(null);
      setPlaying(false);
      return;
    }
    let alive = true;
    import('../data/experimentDetails').then((mod) => {
      if (alive) {
        setActiveDetail(mod.getExperimentDetail(lessonParam));
        setBeatIdx(0);
        setPlaying(true);
      }
    });
    return () => {
      alive = false;
    };
  }, [lessonParam]);

  useEffect(() => {
    if (!playing || !activeDetail) return;
    const timer = window.setInterval(() => {
      setBeatIdx((prev) => {
        if (prev >= activeDetail.storyboard.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 4500);
    return () => window.clearInterval(timer);
  }, [playing, activeDetail]);

  const filtered = useMemo(() => {
    const q = deferredQ.trim().toLowerCase();
    return EXPERIMENTS_INDEX.filter((e) => {
      if (subject !== 'all' && e.subject !== subject) return false;
      if (grade !== 'all' && e.grade !== grade) return false;
      if (q && !`${e.lessonCode} ${e.title} ${e.subtitle} lop ${e.grade}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [subject, grade, deferredQ]);

  const openLecture = (id: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('lesson', id);
    setSearchParams(next);
  };

  const closeLecture = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('lesson');
    setSearchParams(next);
  };

  const currentBeat = activeDetail?.storyboard[beatIdx];

  return (
    <div className="h-full overflow-y-auto px-4 py-7 sm:px-6 lab-scroll">
      <div className="mx-auto max-w-[1200px] space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Bài giảng minh họa từng bước</h1>
            <p className="mt-1 text-sm text-slate-600">
              16 bài giảng phân cảnh theo tiến trình thí nghiệm, công thức KaTeX và liên kết thẳng vào phòng Lab 3D.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm bài giảng…"
              aria-label="Tìm bài giảng"
              className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'physics', 'chemistry', 'biology'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSubject(s)}
                className={`min-h-[36px] rounded-xl border px-3.5 text-xs font-bold transition-colors ${
                  subject === s ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {s === 'all' ? 'Tất cả môn' : SUBJECT_META[s].label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 6, 7, 8, 9] as const).map((g) => (
              <button
                key={String(g)}
                type="button"
                onClick={() => setGrade(g)}
                className={`min-h-[34px] rounded-xl border px-3 text-xs font-bold transition-colors ${
                  grade === g ? 'border-blue-700 bg-blue-700 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {g === 'all' ? 'Tất cả lớp' : `Lớp ${g}`}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const sm = SUBJECT_META[item.subject];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openLecture(item.id)}
                className="list-virtual-item group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                  <SubjectThumb subject={item.subject} lessonCode={item.lessonCode} grade={item.grade} />
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/20 transition-colors group-hover:bg-slate-950/35">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-slate-900 shadow-lg transition-transform group-hover:scale-110">
                      <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
                    </span>
                  </div>
                  <span className="absolute bottom-2 right-2 rounded-md bg-slate-950/80 px-2 py-0.5 font-mono text-[10.5px] font-bold text-white tabular-nums">
                    {item.durationLabel}
                  </span>
                </div>
                <div className="p-4">
                  <span className={`inline-flex rounded-md border px-2 py-0.5 text-[10.5px] font-bold ${sm.badgeCls}`}>
                    {sm.label} · Lớp {item.grade}
                  </span>
                  <h2 className="mt-2 text-sm font-extrabold text-slate-900 group-hover:text-blue-700">
                    {item.lessonCode}: {item.title}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{item.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Storyboard Lecture Modal */}
      <Modal
        open={Boolean(activeDetail)}
        onClose={closeLecture}
        title={activeDetail ? `${activeDetail.lessonCode}: ${activeDetail.title}` : ''}
        subtitle={activeDetail ? `Bài giảng phân cảnh · KHTN ${activeDetail.grade}` : ''}
        maxWidthClass="max-w-3xl"
      >
        {activeDetail && currentBeat && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 text-white">
              <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2.5">
                <span className="font-mono text-xs font-bold text-sky-400 tabular-nums">
                  {currentBeat.timeRange} · Phân cảnh {beatIdx + 1}/{activeDetail.storyboard.length}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-slate-200">
                  Bước {currentBeat.stepId.toUpperCase()}
                </span>
              </div>

              <div className="space-y-4 p-5 sm:p-6">
                <h3 className="text-lg font-extrabold text-white">{currentBeat.title}</h3>
                <p className="text-sm leading-relaxed text-slate-200">
                  <SafeInlineText text={currentBeat.narration} />
                </p>
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3.5 text-xs text-sky-100">
                  <span className="font-extrabold uppercase tracking-wider text-sky-300">Gợi ý quan sát 3D: </span>
                  <SafeInlineText text={currentBeat.visualCue} />
                </div>
                {activeDetail.equations[0] && (
                  <div className="rounded-xl border border-slate-700 bg-slate-900/90 p-3 text-center text-white">
                    <SafeMath tex={activeDetail.equations[0].tex} display />
                  </div>
                )}
              </div>

              {/* Timeline Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-900 px-4 py-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPlaying((v) => !v)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 text-xs font-bold text-slate-950 hover:bg-sky-400"
                  >
                    {playing ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>{playing ? 'Tạm dừng' : 'Phát tự động'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBeatIdx(0);
                      setPlaying(true);
                    }}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                    aria-label="Phát lại từ đầu"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex gap-1.5">
                  {activeDetail.storyboard.map((b, i) => (
                    <button
                      key={b.timeRange}
                      type="button"
                      onClick={() => {
                        setBeatIdx(i);
                        setPlaying(false);
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                        i === beatIdx ? 'bg-white text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      Cảnh {i + 1}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Thực hành tương tác trực tiếp ngay sau khi xem hướng dẫn:
              </p>
              <Link
                to={`/lab/${activeDetail.id}`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white hover:bg-blue-800"
              >
                <span>Mở mô phỏng 3D ngay</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
