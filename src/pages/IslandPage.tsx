import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Music,
  Pause,
  Play,
  SkipForward,
  Users,
  Volume2,
  VolumeX
} from 'lucide-react';
import { CURATED_ISLAND_QUESTIONS, ISLANDS } from '../data/islandsData';
import { SUBJECT_META } from '../data/experimentsIndex';
import type { IslandDef, IslandQuestion, QuizBankData, SubjectId } from '../types/science';
import { IslandAudioEngine } from '../services/webAudioEngine';
import { SafeInlineText } from '../components/SafeMath';

const QUESTION_SEC = 30;
const EXPLAIN_SEC = 10;
const LETTERS = ['A', 'B', 'C', 'D'] as const;

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export default function IslandPage() {
  const audioRef = useRef<IslandAudioEngine | null>(null);
  if (!audioRef.current) audioRef.current = new IslandAudioEngine();

  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');
  const [selectedIsland, setSelectedIsland] = useState<IslandDef | null>(null);
  const [questions, setQuestions] = useState<IslandQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [phase, setPhase] = useState<'question' | 'explain'>('question');
  const [secondsLeft, setSecondsLeft] = useState(QUESTION_SEC);
  const [paused, setPaused] = useState(false);
  const [bgmOn, setBgmOn] = useState(true);
  const [sfxOn, setSfxOn] = useState(true);
  const [teamScores, setTeamScores] = useState<{ t1: number; t2: number }>({ t1: 0, t2: 0 });
  const prevSecRef = useRef(QUESTION_SEC);

  useEffect(() => {
    const engine = audioRef.current;
    return () => {
      engine?.dispose();
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setBgmDucked(selectedIsland !== null && phase === 'explain');
  }, [selectedIsland, phase]);

  const currentQ = questions[qIdx] ?? null;

  const goNext = () => {
    if (questions.length === 0) return;
    audioRef.current?.playClick();
    setQIdx((i) => (i + 1) % questions.length);
    setPhase('question');
    setSecondsLeft(QUESTION_SEC);
    prevSecRef.current = QUESTION_SEC;
    setPaused(false);
  };

  const revealNow = () => {
    audioRef.current?.playReveal();
    setPhase('explain');
    setSecondsLeft(EXPLAIN_SEC);
    prevSecRef.current = EXPLAIN_SEC;
    setPaused(false);
  };

  useEffect(() => {
    if (!selectedIsland || !currentQ || paused) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [selectedIsland, currentQ, paused, phase]);

  useEffect(() => {
    if (!selectedIsland || !currentQ || paused || secondsLeft === prevSecRef.current) return;
    prevSecRef.current = secondsLeft;
    if (phase === 'question') {
      if (secondsLeft === 0) revealNow();
      else if (secondsLeft <= 5) audioRef.current?.playTick(true);
      else if (secondsLeft <= 10) audioRef.current?.playTick(false);
    } else if (secondsLeft === 0) {
      goNext();
    }
  }, [secondsLeft, phase, selectedIsland, currentQ, paused]);

  const openIsland = async (island: IslandDef) => {
    audioRef.current?.unlock();
    audioRef.current?.playClick();
    setSelectedIsland(island);
    setPhase('question');
    setSecondsLeft(QUESTION_SEC);
    prevSecRef.current = QUESTION_SEC;
    setPaused(false);

    const pool: IslandQuestion[] = CURATED_ISLAND_QUESTIONS.filter((q) => q.subject === island.subject);
    try {
      const res = await fetch('/data/quiz-bank.json');
      if (res.ok) {
        const data = (await res.json()) as QuizBankData;
        const matchedLessons = (data.lessons ?? []).filter(
          (l) => l.subject === island.subject && island.grades.includes(l.grade)
        );
        for (const l of matchedLessons) {
          for (const item of l.questions) {
            pool.push({
              id: `${l.id}-${item.id}`,
              subject: l.subject,
              grade: l.grade,
              lessonCode: l.lessonCode,
              lessonTitle: l.title,
              q: item.q,
              options: item.options,
              answer: item.answer,
              explanation: item.explanation
            });
          }
        }
      }
    } catch {
      // keep curated fallback
    }

    const dedup = new Map<string, IslandQuestion>();
    pool.forEach((q) => dedup.set(q.q, q));
    setQuestions(shuffle(Array.from(dedup.values())));
    setQIdx(0);
  };

  const visibleIslands = useMemo(
    () => (subjectFilter === 'all' ? ISLANDS : ISLANDS.filter((i) => i.subject === subjectFilter)),
    [subjectFilter]
  );

  const toggleBgm = () => {
    const next = !bgmOn;
    setBgmOn(next);
    audioRef.current?.unlock();
    audioRef.current?.setBgmEnabled(next);
    audioRef.current?.playClick();
  };

  const toggleSfx = () => {
    const next = !sfxOn;
    setSfxOn(next);
    audioRef.current?.unlock();
    audioRef.current?.setSfxEnabled(next);
  };

  if (selectedIsland && currentQ) {
    const totalSec = phase === 'question' ? QUESTION_SEC : EXPLAIN_SEC;
    const radius = 34;
    const circum = 2 * Math.PI * radius;
    const dashOffset = circum * (1 - secondsLeft / totalSec);
    const strokeColor =
      phase === 'explain' ? '#10b981' : secondsLeft <= 5 ? '#ef4444' : secondsLeft <= 10 ? '#f59e0b' : '#0284c7';

    return (
      <div className="h-full overflow-y-auto bg-gradient-to-b from-sky-100 via-sky-50 to-white px-4 py-5 sm:px-6 lab-scroll">
        <div className="mx-auto max-w-4xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  audioRef.current?.playClick();
                  setSelectedIsland(null);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Chọn đảo khác
              </button>
              <span
                className="inline-flex items-center rounded-xl px-3 py-1.5 text-xs font-extrabold text-white shadow-sm"
                style={{ backgroundColor: selectedIsland.themeColor }}
              >
                {selectedIsland.name} · {selectedIsland.levelLabel}
              </span>
              <span className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs font-bold text-slate-700 tabular-nums">
                Câu {qIdx + 1}/{questions.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleBgm}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
                  bgmOn ? 'border-blue-700 bg-blue-700 text-white' : 'border-slate-300 bg-white text-slate-600'
                }`}
              >
                <Music className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{bgmOn ? 'Nhạc bật' : 'Tắt nhạc'}</span>
              </button>
              <button
                type="button"
                onClick={toggleSfx}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
                  sfxOn ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-slate-300 bg-white text-slate-600'
                }`}
              >
                {sfxOn ? <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> : <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{sfxOn ? 'SFX' : 'Tắt tiếng'}</span>
              </button>
            </div>
          </div>

          {/* Countdown & 2-Team Scoreboard */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90" aria-hidden="true">
                  <circle cx="40" cy="40" r={radius} fill="#ffffff" stroke="#e2e8f0" strokeWidth="6" />
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={circum}
                    strokeDashoffset={dashOffset}
                    className="transition-[stroke-dashoffset] duration-700 ease-linear"
                  />
                </svg>
                <span className="absolute font-mono text-2xl font-black text-slate-900 tabular-nums">
                  {secondsLeft}
                </span>
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900 sm:text-base">
                  {phase === 'question' ? 'Đếm ngược viết đáp án lên bảng' : 'Đáp án đúng & Giải thích'}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  {phase === 'question' ? 'Các đội giơ bảng A, B, C hoặc D trước khi hết giờ' : `Tự chuyển câu sau ${secondsLeft} giây`}
                </p>
              </div>
            </div>

            {/* Classroom Team Score Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTeamScores((s) => ({ ...s, t1: s.t1 + 10 }))}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 text-xs font-bold text-white hover:bg-blue-800"
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Đội 1:</span>
                <span className="font-mono font-black tabular-nums">{teamScores.t1}</span>
                <span className="text-[10px] opacity-80">(+10)</span>
              </button>
              <button
                type="button"
                onClick={() => setTeamScores((s) => ({ ...s, t2: s.t2 + 10 }))}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 text-xs font-bold text-white hover:bg-rose-700"
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Đội 2:</span>
                <span className="font-mono font-black tabular-nums">{teamScores.t2}</span>
                <span className="text-[10px] opacity-80">(+10)</span>
              </button>
            </div>
          </div>

          {/* Question Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <span className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-bold ${SUBJECT_META[currentQ.subject].badgeCls}`}>
              {SUBJECT_META[currentQ.subject].label} {currentQ.grade} · {currentQ.lessonCode}: {currentQ.lessonTitle}
            </span>
            <h2 className="mt-3 text-lg font-extrabold leading-relaxed text-slate-900 sm:text-xl">
              <SafeInlineText text={currentQ.q} />
            </h2>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {currentQ.options.map((opt, idx) => {
                const isCorrect = idx === currentQ.answer;
                const revealed = phase === 'explain';
                const cardCls =
                  revealed && isCorrect
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-200'
                    : revealed
                      ? 'border-slate-200 bg-slate-50 text-slate-400 opacity-65'
                      : 'border-slate-200 bg-slate-50/70 text-slate-900';
                return (
                  <div key={idx} className={`flex items-start gap-3 rounded-xl border p-4 transition-colors ${cardCls}`}>
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-base font-black ${
                        revealed && isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white'
                      }`}
                    >
                      {LETTERS[idx]}
                    </span>
                    <div className="min-w-0 flex-1 pt-1 text-sm font-bold leading-snug sm:text-base">
                      <SafeInlineText text={opt} />
                    </div>
                    {revealed && isCorrect && <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-emerald-600" aria-hidden="true" />}
                  </div>
                );
              })}
            </div>

            {phase === 'explain' && (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-950">
                <p className="font-extrabold">Giải thích khoa học:</p>
                <p className="mt-1">
                  <SafeInlineText text={currentQ.explanation} />
                </p>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
                <span>{paused ? 'Tiếp tục đồng hồ' : 'Tạm dừng'}</span>
              </button>
              {phase === 'question' && (
                <button
                  type="button"
                  onClick={revealNow}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>Hiện đáp án ngay</span>
                </button>
              )}
              <button
                type="button"
                onClick={goNext}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800"
              >
                <span>Câu tiếp theo</span>
                <SkipForward className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-gradient-to-b from-sky-500 via-sky-600 to-blue-800 px-4 py-5 sm:px-6 lab-scroll">
      <div className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="rounded-2xl bg-white/95 px-4 py-2.5 shadow-md backdrop-blur-sm">
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900">Quần đảo Khoa học (12 hòn đảo)</h1>
            <p className="text-xs font-medium text-slate-600">
              Chọn hòn đảo Vật lí, Hóa học hoặc Sinh học để tổ chức thi đua 2 đội trên lớp.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1 rounded-xl bg-white/95 p-1 shadow-md">
              {(
                [
                  ['all', 'Tất cả (12)'],
                  ['physics', 'Vật lí (4)'],
                  ['chemistry', 'Hóa học (4)'],
                  ['biology', 'Sinh học (4)']
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    audioRef.current?.unlock();
                    audioRef.current?.playClick();
                    setSubjectFilter(k);
                  }}
                  className={`min-h-[34px] rounded-lg px-3 text-xs font-bold transition-colors ${
                    subjectFilter === k ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleBgm}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white/95 px-3 text-xs font-bold text-slate-800 shadow-md hover:bg-white"
            >
              <Music className="h-4 w-4 text-blue-700" aria-hidden="true" />
              <span>{bgmOn ? 'Nhạc nền' : 'Tắt nhạc'}</span>
            </button>
            <button
              type="button"
              onClick={toggleSfx}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white/95 px-3 text-xs font-bold text-slate-800 shadow-md hover:bg-white"
            >
              {sfxOn ? <Volume2 className="h-4 w-4 text-emerald-700" aria-hidden="true" /> : <VolumeX className="h-4 w-4 text-slate-500" aria-hidden="true" />}
              <span>{sfxOn ? 'SFX' : 'Tắt tiếng'}</span>
            </button>
          </div>
        </div>

        {/* Interactive 12-Island Grid Map */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visibleIslands.map((island, idx) => (
            <button
              key={island.id}
              type="button"
              onClick={() => void openIsland(island)}
              style={{ animationDelay: `${idx * 120}ms` }}
              className="island-bob group flex flex-col items-center rounded-3xl border-2 border-white/40 bg-white/95 p-5 text-center shadow-lg transition-[transform,box-shadow] duration-150 hover:-translate-y-1.5 hover:shadow-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <svg viewBox="0 0 180 104" className="h-24 w-40" aria-hidden="true">
                <ellipse cx="90" cy="84" rx="78" ry="16" fill="#bae6fd" opacity="0.55" />
                <path d="M 22 72 Q 46 96 90 96 Q 134 96 158 72 L 150 56 L 30 56 Z" fill={island.themeColor} />
                <ellipse cx="90" cy="64" rx="68" ry="22" fill="#fde68a" stroke="#1e293b" strokeWidth="2.5" />
                <ellipse cx="90" cy="57" rx="54" ry="15" fill={island.accentHex} stroke="#1e293b" strokeWidth="2" />
                <circle cx="90" cy="36" r="18" fill={island.themeColor} stroke="#ffffff" strokeWidth="3" />
                <text x="90" y="41" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800">
                  {island.subject === 'physics' ? '⚡' : island.subject === 'chemistry' ? '⚗' : '🧬'}
                </text>
              </svg>
              <span
                className="mt-2 rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold text-white"
                style={{ backgroundColor: island.themeColor }}
              >
                {SUBJECT_META[island.subject].label}
              </span>
              <h2 className="mt-2 text-base font-extrabold text-slate-900 group-hover:text-blue-700">{island.name}</h2>
              <p className="mt-0.5 text-xs font-medium text-slate-500">{island.levelLabel}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
