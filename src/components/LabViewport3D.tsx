import { useCallback, useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import {
  Camera,
  Eye,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal
} from 'lucide-react';
import type {
  CameraPreset,
  ExperimentDetail,
  LabTelemetry,
  SceneController,
  StepId
} from '../types/science';
import { createLabScene } from '../three/sceneRegistry';
import { SafeInlineText, SafeMath } from './SafeMath';

export interface LabViewportHandle {
  jumpToStep: (step: StepId) => void;
  captureSnapshot: () => string | null;
}

const TONE_BADGE: Record<string, { border: string; text: string; dot: string }> = {
  blue: { border: 'border-sky-400/50 bg-slate-900/90', text: 'text-sky-300', dot: 'bg-sky-400' },
  orange: { border: 'border-orange-400/50 bg-slate-900/90', text: 'text-orange-300', dot: 'bg-orange-400' },
  amber: { border: 'border-amber-400/50 bg-slate-900/90', text: 'text-amber-300', dot: 'bg-amber-400' },
  teal: { border: 'border-teal-400/50 bg-slate-900/90', text: 'text-teal-300', dot: 'bg-teal-400' },
  emerald: { border: 'border-emerald-400/50 bg-slate-900/90', text: 'text-emerald-300', dot: 'bg-emerald-400' }
};

export const LabViewport3D = forwardRef<
  LabViewportHandle,
  {
    experiment: ExperimentDetail;
    compact?: boolean;
    onTelemetry?: (t: LabTelemetry) => void;
    extraFooterActions?: React.ReactNode;
  }
>(function LabViewport3D({ experiment, compact = false, onTelemetry, extraFooterActions }, ref) {
  const hostRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<SceneController | null>(null);

  const [loading, setLoading] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [retrySeq, setRetrySeq] = useState(0);
  const [controlsOpen, setControlsOpen] = useState(!compact);
  const [legendOpen, setLegendOpen] = useState(false);

  const [paramValues, setParamValues] = useState<Record<string, number | string | boolean>>({});
  const [telemetry, setTelemetry] = useState<LabTelemetry>({
    activeStep: 'a',
    readoutValue: '—',
    readoutUnit: '',
    readoutTone: 'blue',
    stateText: 'Đang khởi tạo mô phỏng…',
    statusSubtitle: experiment.subtitle,
    phaseIndex: 1,
    progress: 0,
    autoPlayStatus: 'idle',
    isPaused: false
  });

  useEffect(() => {
    const defaults: Record<string, number | string | boolean> = {};
    for (const c of experiment.controls) {
      defaults[c.key] = c.defaultValue;
    }
    setParamValues(defaults);
    setControlsOpen(!compact);
  }, [experiment, compact]);

  const handleTelemetry = useCallback(
    (next: LabTelemetry) => {
      setTelemetry(next);
      if (next.params) {
        setParamValues((prev) => {
          let changed = false;
          for (const k of Object.keys(next.params!)) {
            if (prev[k] !== next.params![k]) {
              changed = true;
              break;
            }
          }
          return changed ? { ...prev, ...next.params } : prev;
        });
      }
      onTelemetry?.(next);
    },
    [onTelemetry]
  );

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    let cancelled = false;
    let activeCtrl: SceneController | null = null;

    setLoading(true);
    setWebglError(null);

    createLabScene(experiment.id, el, handleTelemetry, () => cancelled)
      .then((ctrl) => {
        if (!ctrl) return;
        if (cancelled) {
          ctrl.dispose();
          return;
        }
        activeCtrl = ctrl;
        controllerRef.current = ctrl;
        setLoading(false);
        // Only attach debug handle in dev builds (never expose globally in production!)
        if (import.meta.env.DEV) {
          (window as unknown as Record<string, unknown>).__devLabController = ctrl;
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoading(false);
        setWebglError(err instanceof Error ? err.message : 'Không thể khởi tạo WebGL 2 trên trình duyệt này.');
      });

    return () => {
      cancelled = true;
      activeCtrl?.dispose();
      controllerRef.current = null;
      if (import.meta.env.DEV) {
        delete (window as unknown as Record<string, unknown>).__devLabController;
      }
    };
  }, [experiment.id, handleTelemetry, retrySeq]);

  useImperativeHandle(
    ref,
    () => ({
      jumpToStep: (step: StepId) => {
        controllerRef.current?.setStep(step, false);
      },
      captureSnapshot: () => controllerRef.current?.captureSnapshot(960) ?? null
    }),
    []
  );

  const updateParam = (key: string, val: number | string | boolean) => {
    setParamValues((prev) => ({ ...prev, [key]: val }));
    controllerRef.current?.setParam(key, val);
  };

  const setCamera = (preset: CameraPreset) => {
    controllerRef.current?.setCameraPreset(preset);
  };

  const tone = TONE_BADGE[telemetry.readoutTone] ?? TONE_BADGE.blue;

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-slate-950">
      <div
        ref={hostRef}
        className="relative h-full w-full touch-none select-none"
        aria-label={`Mô phỏng 3D ${experiment.title}`}
      />

      {loading && !webglError && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs">
          <div className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-200 shadow-lg">
            Đang nạp mô hình thí nghiệm 3D…
          </div>
        </div>
      )}

      {webglError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/90 p-5">
          <div className="max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-5 text-center text-white shadow-xl">
            <p className="text-sm font-bold">Chưa khởi tạo được đồ họa 3D WebGL</p>
            <p className="mt-1.5 text-xs text-slate-300">{webglError}</p>
            <button
              type="button"
              onClick={() => setRetrySeq((n) => n + 1)}
              className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Thử lại
            </button>
          </div>
        </div>
      )}

      {/* Top Left Precision Instrument HUD */}
      <div className="pointer-events-none absolute left-3 top-3 z-20 flex max-w-[calc(100%-24px)] flex-col gap-2 sm:max-w-[340px]">
        <div className={`rounded-2xl border px-3.5 py-2.5 text-white shadow-xl backdrop-blur-md ${tone.border}`}>
          <div className="flex items-baseline gap-2">
            <span className={`font-mono text-2xl font-extrabold leading-none tabular-nums sm:text-3xl ${tone.text}`}>
              {telemetry.readoutValue}
            </span>
            <span className="text-xs font-bold text-slate-300">{telemetry.readoutUnit}</span>
          </div>
          {telemetry.secondaryMetric && (
            <p className="mt-1 font-mono text-[11px] font-medium text-slate-300 tabular-nums">
              {telemetry.secondaryMetric}
            </p>
          )}
          <div className="mt-1.5 flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-100">
            <span className={`h-2 w-2 shrink-0 rounded-full ${tone.dot}`} aria-hidden="true" />
            <span className="truncate">{telemetry.stateText}</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-sky-400 transition-[width] duration-200"
              style={{ width: `${Math.round(Math.max(0, Math.min(1, telemetry.progress)) * 100)}%` }}
            />
          </div>
        </div>

        {/* Step switcher pills */}
        <div className="pointer-events-auto inline-flex w-fit items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-900/85 p-1 backdrop-blur-md">
          {(['a', 'b', 'c'] as StepId[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => controllerRef.current?.setStep(s, false)}
              className={`min-h-[30px] rounded-lg px-2.5 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                telemetry.activeStep === s
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Bước {s}
            </button>
          ))}
        </div>
      </div>

      {/* Top Right Controls & Legend Drawer */}
      <div className="pointer-events-none absolute right-3 top-3 z-20 flex max-h-[calc(100%-150px)] flex-col items-end gap-2">
        <div className="pointer-events-auto flex items-center gap-1.5">
          {!compact && (
            <div className="hidden items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-900/85 p-1 backdrop-blur-md sm:inline-flex">
              {(
                [
                  ['overview', 'Tổng thể'],
                  ['closeup', 'Cận cảnh'],
                  ['top', 'Từ trên']
                ] as [CameraPreset, string][]
              ).map(([preset, lbl]) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCamera(preset)}
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <Camera className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  <span>{lbl}</span>
                </button>
              ))}
            </div>
          )}

          {experiment.legend && experiment.legend.length > 0 && (
            <button
              type="button"
              onClick={() => setLegendOpen((v) => !v)}
              aria-expanded={legendOpen}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 text-xs font-bold text-slate-100 backdrop-blur-md transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <Eye className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span className="hidden sm:inline">Chú giải</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setControlsOpen((v) => !v)}
            aria-expanded={controlsOpen}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 text-xs font-bold text-slate-100 backdrop-blur-md transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span>Điều khiển</span>
          </button>

          <button
            type="button"
            onClick={() => {
              controllerRef.current?.reset();
              const defaults: Record<string, number | string | boolean> = {};
              for (const c of experiment.controls) defaults[c.key] = c.defaultValue;
              setParamValues(defaults);
            }}
            title="Đặt lại thí nghiệm"
            aria-label="Đặt lại thí nghiệm"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-600 text-white shadow-sm transition-colors hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {controlsOpen && (
          <div className="pointer-events-auto w-[250px] space-y-3 overflow-y-auto rounded-2xl border border-slate-700/90 bg-slate-900/95 p-3.5 text-white shadow-2xl backdrop-blur-md lab-scroll sm:w-[270px]">
            <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
              Tham số thí nghiệm
            </p>
            {experiment.controls.map((ctrl) => {
              const cur = paramValues[ctrl.key] ?? ctrl.defaultValue;
              if (ctrl.type === 'slider') {
                return (
                  <div key={ctrl.key} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label htmlFor={`ctrl-${ctrl.key}`} className="font-semibold text-slate-200">
                        {ctrl.label}
                      </label>
                      <span className="font-mono font-bold text-sky-300 tabular-nums">
                        {String(cur)} {ctrl.unit}
                      </span>
                    </div>
                    <input
                      id={`ctrl-${ctrl.key}`}
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      step={ctrl.step}
                      value={Number(cur)}
                      onChange={(e) => updateParam(ctrl.key, Number(e.target.value))}
                      className="h-2 w-full cursor-pointer accent-sky-400"
                    />
                  </div>
                );
              }
              if (ctrl.type === 'select') {
                return (
                  <div key={ctrl.key} className="space-y-1">
                    <label htmlFor={`ctrl-${ctrl.key}`} className="block text-xs font-semibold text-slate-200">
                      {ctrl.label}
                    </label>
                    <select
                      id={`ctrl-${ctrl.key}`}
                      value={String(cur)}
                      onChange={(e) => updateParam(ctrl.key, e.target.value)}
                      className="h-9 w-full rounded-xl border border-slate-600 bg-slate-800 px-2.5 text-xs font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                    >
                      {ctrl.options.map((opt) => (
                        <option key={opt.value} value={opt.value} className="bg-slate-900 text-white">
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }
              return (
                <div key={ctrl.key} className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-200">{ctrl.label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(cur)}
                    onClick={() => updateParam(ctrl.key, !cur)}
                    className={`rounded-lg px-3 py-1 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      cur ? 'bg-emerald-500 text-slate-950' : 'bg-slate-700 text-slate-200'
                    }`}
                  >
                    {cur ? ctrl.onLabel : ctrl.offLabel}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {legendOpen && experiment.legend && (
          <div className="pointer-events-auto w-[250px] space-y-2 overflow-y-auto rounded-2xl border border-slate-700/90 bg-slate-900/95 p-3.5 text-white shadow-2xl backdrop-blur-md lab-scroll sm:w-[270px]">
            <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
              Chú giải mô hình
            </p>
            {experiment.legend.map((item) => (
              <div key={item.id} className="flex items-start gap-2.5">
                <span
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full border border-white/30"
                  style={{ backgroundColor: item.swatch }}
                  aria-hidden="true"
                />
                <div className="min-w-0 text-[11px]">
                  <div className="font-bold text-slate-100">
                    <SafeMath tex={item.formulaTex} />
                  </div>
                  <p className="text-slate-300">{item.note}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Caption & Action Bar */}
      <div className={`pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-col items-center gap-2 ${compact ? '' : 'sm:right-[150px]'}`}>
        {!compact && (
          <div
            role="status"
            aria-live="polite"
            className="inline-flex max-w-[96%] flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/95 px-3.5 py-2 text-center text-xs font-medium text-white shadow-xl backdrop-blur-md"
          >
            <span className="rounded-md bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-slate-950">
              Hiện tượng
            </span>
            <SafeInlineText text={telemetry.statusSubtitle} />
          </div>
        )}

        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/95 p-1.5 shadow-xl backdrop-blur-md">
          <button
            type="button"
            onClick={() => controllerRef.current?.toggleAutoPlay()}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
              telemetry.autoPlayStatus === 'running'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {telemetry.autoPlayStatus === 'running' ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tạm dừng</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {telemetry.autoPlayStatus === 'paused'
                    ? 'Tiếp tục'
                    : telemetry.autoPlayStatus === 'completed'
                      ? 'Chạy lại mô phỏng'
                      : 'Tự chạy 3 bước'}
                </span>
              </>
            )}
          </button>
          {extraFooterActions}
        </div>
      </div>
    </div>
  );
});
