import { useEffect, useRef, useState } from 'react';
import { Bot, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import type { AiSegment, ExperimentDetail, LabTelemetry } from '../types/science';
import { askAiTutor } from '../services/aiTutorClient';
import { SafeInlineText } from './SafeMath';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text?: string;
  segments?: AiSegment[];
  isOfflineFallback?: boolean;
}

const MAX_LEN = 500;

export default function AiTutorWidget({
  experiment,
  telemetry
}: {
  experiment: ExperimentDetail;
  telemetry: LabTelemetry | null;
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    setLoading(false);
    setTurns([
      {
        id: `welcome-${experiment.id}`,
        role: 'assistant',
        segments: [
          {
            stage: 'intro',
            label: `Gia sư ${experiment.lessonCode}`,
            text: `Xin chào! Mình hỗ trợ bạn thí nghiệm "${experiment.title}". Hãy hỏi về các bước làm, công thức hoặc cách đọc số liệu 3D.`
          }
        ]
      }
    ]);
  }, [experiment.id, experiment.lessonCode, experiment.title]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [turns, open, loading]);

  const sendQuestion = async (raw: string) => {
    const q = raw.trim().slice(0, MAX_LEN);
    if (!q || loading) return;
    setOpen(true);
    setInput('');
    setTurns((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: q }]);
    setLoading(true);

    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const history = turns
      .filter((t) => t.id.startsWith('u-') || t.id.startsWith('a-'))
      .slice(-6)
      .map((t) => ({
        role: t.role,
        content: t.text ?? t.segments?.map((s) => s.text).join(' ') ?? ''
      }));

    try {
      const reply = await askAiTutor({
        question: q,
        experiment,
        telemetry,
        history,
        signal: ctrl.signal
      });
      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          segments: reply.segments,
          isOfflineFallback: reply.isOfflineFallback
        }
      ]);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const quickPrompts = [
    `Hướng dẫn các bước làm ${experiment.lessonCode}`,
    `Số liệu cần ghi trong ${experiment.lessonCode} là gì?`,
    `Giải thích hiện tượng & kết luận của bài này`
  ];

  return (
    <div className="pointer-events-none absolute bottom-4 right-4 z-30 flex flex-col items-end gap-2.5">
      {open && (
        <aside
          role="dialog"
          aria-label="Gia sư AI KhoaHoc3D"
          className="pointer-events-auto flex max-h-[min(480px,calc(100dvh-190px))] w-[340px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-[390px]"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 bg-slate-900 px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 text-sky-300">
                <Bot className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold">Gia sư KhoaHoc3D</p>
                <p className="truncate text-[10.5px] text-slate-300">
                  {experiment.lessonCode} · KHTN {experiment.grade}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setTurns([
                    {
                      id: `reset-${Date.now()}`,
                      role: 'assistant',
                      segments: [
                        {
                          stage: 'intro',
                          label: 'Hội thoại mới',
                          text: `Bạn cần mình giải thích phần nào trong ${experiment.lessonCode}: ${experiment.title}?`
                        }
                      ]
                    }
                  ])
                }
                aria-label="Làm mới hội thoại"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Thu gọn gia sư"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-1.5 border-b border-slate-100 bg-slate-50 px-3 py-2">
            {quickPrompts.map((p) => (
              <button
                key={p}
                type="button"
                disabled={loading}
                onClick={() => void sendQuestion(p)}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 disabled:opacity-50"
              >
                {p}
              </button>
            ))}
          </div>

          <div ref={scrollRef} className="min-h-[160px] flex-1 space-y-3 overflow-y-auto overscroll-contain p-3.5 lab-scroll">
            {turns.map((t) =>
              t.role === 'user' ? (
                <div key={t.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-blue-700 px-3.5 py-2 text-xs font-medium leading-relaxed text-white">
                    {t.text}
                  </div>
                </div>
              ) : (
                <div key={t.id} className="space-y-1.5">
                  {t.segments?.map((seg, i) => (
                    <div key={i} className="rounded-2xl rounded-bl-sm border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">{seg.label}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-700">
                        <SafeInlineText text={seg.text} />
                      </p>
                    </div>
                  ))}
                  {t.isOfflineFallback && (
                    <p className="text-[10px] font-medium text-slate-400">
                      Trả lời từ kho kiến thức chuẩn tại máy (không cần khóa API)
                    </p>
                  )}
                </div>
              )
            )}
            {loading && (
              <div className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-blue-600" aria-hidden="true" />
                Đang phân tích bài thí nghiệm…
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
            className="flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              maxLength={MAX_LEN}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi về thí nghiệm này…"
              aria-label="Câu hỏi cho Gia sư KhoaHoc3D"
              className="h-10 min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Gửi câu hỏi"
              className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3 text-xs font-bold text-white transition-colors hover:bg-slate-800 disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Gửi</span>
            </button>
          </form>
        </aside>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Thu gọn Gia sư AI' : 'Mở Gia sư AI'}
        className="pointer-events-auto inline-flex h-12 items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-4 text-xs font-bold text-white shadow-xl transition-transform hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
      >
        <Bot className="h-4 w-4 text-sky-400" aria-hidden="true" />
        <span>Gia sư AI</span>
      </button>
    </div>
  );
}
