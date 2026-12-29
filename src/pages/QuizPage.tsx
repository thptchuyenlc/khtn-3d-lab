import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, Search, XCircle } from 'lucide-react';
import type { GradeLevel, QuizBankData, QuizLesson, SubjectId } from '../types/science';
import { SUBJECT_META } from '../data/experimentsIndex';
import { SafeInlineText } from '../components/SafeMath';

const BEST_SCORE_KEY = 'khoahoc3d_quiz_scores_v1';
const LETTERS = ['A', 'B', 'C', 'D'] as const;

export default function QuizPage() {
  const [lessons, setLessons] = useState<QuizLesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [subject, setSubject] = useState<SubjectId | 'all'>('all');
  const [grade, setGrade] = useState<GradeLevel | 'all'>('all');
  const [query, setQuery] = useState('');
  const deferredQ = useDeferredValue(query);

  const [activeLesson, setActiveLesson] = useState<QuizLesson | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [finished, setFinished] = useState(false);

  // Store ONLY compact best scores in localStorage (quiz-bank.json is cached by Service Worker SWR!)
  const [bestScores, setBestScores] = useState<Record<string, { best: number; total: number }>>(() => {
    try {
      const raw = localStorage.getItem(BEST_SCORE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    let alive = true;
    fetch('/data/quiz-bank.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<QuizBankData>;
      })
      .then((data) => {
        if (alive) {
          setLessons(data.lessons ?? []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (alive) {
          setLoadError('Không thể tải ngân hàng câu hỏi. Hãy kiểm tra kết nối mạng.');
          setLoading(false);
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = deferredQ.trim().toLowerCase();
    return lessons.filter((l) => {
      if (subject !== 'all' && l.subject !== subject) return false;
      if (grade !== 'all' && l.grade !== grade) return false;
      if (q && !`${l.lessonCode} ${l.title} ${l.chapter} lop ${l.grade}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [lessons, subject, grade, deferredQ]);

  const startLesson = (lesson: QuizLesson) => {
    setActiveLesson(lesson);
    setQIndex(0);
    setAnswers({});
    setFinished(false);
  };

  const finishLesson = () => {
    if (!activeLesson) return;
    const score = activeLesson.questions.reduce((acc, q, idx) => acc + (answers[idx] === q.answer ? 1 : 0), 0);
    setFinished(true);
    setBestScores((prev) => {
      const prevBest = prev[activeLesson.id]?.best ?? -1;
      if (score <= prevBest) return prev;
      const next = { ...prev, [activeLesson.id]: { best: score, total: activeLesson.questions.length } };
      try {
        localStorage.setItem(BEST_SCORE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  if (activeLesson) {
    const total = activeLesson.questions.length;
    const score = activeLesson.questions.reduce((acc, q, idx) => acc + (answers[idx] === q.answer ? 1 : 0), 0);

    if (finished) {
      return (
        <div className="flex h-full items-center justify-center overflow-y-auto p-4 lab-scroll">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
            <span className={`inline-flex rounded-lg border px-2.5 py-0.5 text-xs font-bold ${SUBJECT_META[activeLesson.subject].badgeCls}`}>
              {SUBJECT_META[activeLesson.subject].label} · Lớp {activeLesson.grade}
            </span>
            <h1 className="mt-3 text-lg font-extrabold text-slate-900">
              {activeLesson.lessonCode}: {activeLesson.title}
            </h1>
            <p className="mt-4 font-mono text-5xl font-extrabold text-blue-700 tabular-nums">
              {score}/{total}
            </p>
            <p className="mt-2 text-sm text-slate-600">
              {score === total
                ? 'Xuất sắc! Bạn đã nắm vững toàn bộ kiến thức bài này.'
                : 'Hãy xem lại phần mô phỏng 3D và thử làm lại để đạt điểm tối đa nhé.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => startLesson(activeLesson)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Làm lại
              </button>
              <Link
                to={`/lab/${activeLesson.experimentId}`}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white hover:bg-blue-800"
              >
                Xem thí nghiệm 3D
              </Link>
              <button
                type="button"
                onClick={() => setActiveLesson(null)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Danh sách đề
              </button>
            </div>
          </div>
        </div>
      );
    }

    const q = activeLesson.questions[qIndex];
    const picked = answers[qIndex];
    const hasAnswered = picked !== undefined;

    return (
      <div className="h-full overflow-y-auto px-4 py-6 sm:px-6 lab-scroll">
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveLesson(null)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Danh sách đề
            </button>
            <span className="rounded-xl border border-slate-200 bg-white px-3 py-1 font-mono text-xs font-extrabold text-slate-800 tabular-nums">
              Câu {qIndex + 1} / {total}
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-blue-700 transition-[width] duration-200"
              style={{ width: `${Math.round(((qIndex + 1) / total) * 100)}%` }}
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <p className="text-xs font-bold text-slate-500">
              {SUBJECT_META[activeLesson.subject].label} {activeLesson.grade} · {activeLesson.lessonCode}: {activeLesson.title}
            </p>
            <h2 className="mt-2 text-base font-extrabold leading-relaxed text-slate-900 sm:text-lg">
              <SafeInlineText text={q.q} />
            </h2>

            <div className="mt-5 space-y-2.5">
              {q.options.map((opt, idx) => {
                const isChosen = picked === idx;
                const isRight = idx === q.answer;
                let cls = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400 hover:bg-blue-50/40';
                if (hasAnswered) {
                  if (isRight) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                  else if (isChosen) cls = 'border-rose-500 bg-rose-50 text-rose-950';
                  else cls = 'border-slate-200 bg-slate-50 text-slate-400 opacity-70';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={hasAnswered}
                    onClick={() => setAnswers((prev) => ({ ...prev, [qIndex]: idx }))}
                    className={`flex min-h-[50px] w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${cls}`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-extrabold text-slate-800">
                      {LETTERS[idx]}
                    </span>
                    <span className="min-w-0 flex-1">
                      <SafeInlineText text={opt} />
                    </span>
                    {hasAnswered && isRight && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />}
                    {hasAnswered && isChosen && !isRight && <XCircle className="h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            {hasAnswered && (
              <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs leading-relaxed text-slate-800">
                <p className="font-extrabold text-blue-900">Giải thích:</p>
                <p className="mt-1">
                  <SafeInlineText text={q.explanation} />
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={qIndex === 0}
              onClick={() => setQIndex((i) => Math.max(0, i - 1))}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-45"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Câu trước
            </button>
            <button
              type="button"
              onClick={() => (qIndex === total - 1 ? finishLesson() : setQIndex((i) => i + 1))}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-slate-900 px-5 text-xs font-bold text-white hover:bg-slate-800"
            >
              <span>{qIndex === total - 1 ? 'Xem kết quả' : 'Câu tiếp'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-7 sm:px-6 lab-scroll">
      <div className="mx-auto max-w-[1200px] space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Trắc nghiệm ôn tập KHTN</h1>
            <p className="mt-1 text-sm text-slate-600">
              Bộ câu hỏi ôn tập có giải thích chi tiết theo từng bài thí nghiệm Vật lí, Hóa học và Sinh học (Lớp 6–9).
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên bài ôn tập…"
              aria-label="Tìm đề trắc nghiệm"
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

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-500">
            Đang tải bộ đề trắc nghiệm…
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm font-semibold text-rose-800">
            {loadError}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((lesson) => {
              const sm = SUBJECT_META[lesson.subject];
              const best = bestScores[lesson.id];
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => startLesson(lesson)}
                  className="list-virtual-item flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-[transform,border-color,box-shadow] duration-150 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-md border px-2 py-0.5 text-[10.5px] font-bold ${sm.badgeCls}`}>
                        {sm.label} · Lớp {lesson.grade}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10.5px] font-bold text-slate-600 tabular-nums">
                        {lesson.questions.length} câu
                      </span>
                      {best && (
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-[10.5px] font-bold text-emerald-800 tabular-nums">
                          Cao nhất: {best.best}/{best.total}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2.5 text-sm font-extrabold text-slate-900">
                      {lesson.lessonCode}: {lesson.title}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">{lesson.chapter}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-end text-xs font-bold text-blue-700">
                    Bắt đầu làm bài →
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
