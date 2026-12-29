import type { AiReply, ExperimentDetail, LabTelemetry } from '../types/science';

const MAX_QUESTION_LEN = 500;
const OFF_TOPIC_RE =
  /\b(bong da|world cup|fifa|lien quan|free fire|valorant|pubg|minecraft|tiktok|facebook|crush|nguoi yeu|xo so|chung khoan|bitcoin|crypto|chinh tri|bau cu|viet code|javascript|python)\b/i;
const SCIENCE_RE =
  /\b(thi nghiem|vat li|vat ly|hoa hoc|sinh hoc|khtn|lo xo|guong|archimedes|don bay|lang kinh|ohm|nuoc|bohr|nguyen tu|bao toan|ph|acid|base|kim loai|te bao|quang hop|tim|tuan hoan|phoi|ho hap|dna|quan the|rung mua|sinh thai|mat do|phan bo|canh tranh|suc chua|nhom tuoi|tang tan|huou|so lieu|ket luan|cong thuc)\b/i;

function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function buildOfflineFallback(
  question: string,
  experiment: ExperimentDetail,
  telemetry: LabTelemetry | null
): AiReply {
  const qNorm = stripDiacritics(question).toLowerCase();
  const isOffTopic = OFF_TOPIC_RE.test(qNorm) && !SCIENCE_RE.test(qNorm);

  if (isOffTopic) {
    const segments: AiReply['segments'] = [
      {
        stage: 'intro',
        label: 'Ngoài phạm vi KHTN',
        text: 'Mình là Gia sư KhoaHoc3D nên chỉ hỗ trợ kiến thức và thí nghiệm Khoa học tự nhiên THCS (Vật lí, Hóa học, Sinh học).'
      },
      {
        stage: 'check',
        label: 'Quay lại bài học',
        text: `Bạn đang mở ${experiment.lessonCode}: ${experiment.title}. Bạn muốn mình hướng dẫn các bước làm, công thức hay giải thích hiện tượng?`
      }
    ];
    return {
      segments,
      answer: segments.map((s) => s.text).join(' '),
      emotion: 'happy',
      offTopic: true,
      isOfflineFallback: true,
      modelUsed: 'local-guard'
    };
  }

  const stepSummary = experiment.readings
    .map((r) => `${r.shortLabel} (${r.valueLabel}): ${r.stateLabel}`)
    .join('; ');

  const liveLine = telemetry
    ? `Ngay trên màn hình 3D hiện tại đang ở bước ${telemetry.activeStep.toUpperCase()} với chỉ số ${telemetry.readoutValue} ${telemetry.readoutUnit} (${telemetry.stateText}).`
    : 'Hãy kéo thanh điều khiển bên phải hoặc bấm "Xem mô phỏng" để quan sát trực tiếp.';

  const segments: AiReply['segments'] = [
    {
      stage: 'intro',
      label: `Trọng tâm ${experiment.lessonCode}`,
      text: `${experiment.title} (KHTN ${experiment.grade}): ${experiment.shortParagraph}`
    },
    {
      stage: 'steps',
      label: 'Các bước & số liệu chuẩn',
      text: stepSummary
    },
    {
      stage: 'data',
      label: 'Trạng thái 3D hiện tại',
      text: liveLine
    },
    {
      stage: 'check',
      label: 'Kết luận cần ghi nhớ',
      text: experiment.conclusionParagraph
    }
  ];

  return {
    segments,
    answer: segments.map((s) => s.text).join(' '),
    emotion: 'guiding',
    offTopic: false,
    isOfflineFallback: true,
    modelUsed: 'offline-context'
  };
}

/**
 * Hardened AI Tutor client:
 * - Sends ONLY `experimentId`, sanitized `question` (<=500 chars), compact numeric/text telemetry,
 *   and bounded history (<=6 turns). Server looks up trusted lesson data itself to block prompt injection.
 */
export async function askAiTutor(params: {
  question: string;
  experiment: ExperimentDetail;
  telemetry: LabTelemetry | null;
  history: { role: 'user' | 'assistant'; content: string }[];
  signal?: AbortSignal;
}): Promise<AiReply> {
  const cleanQuestion = params.question.trim().slice(0, MAX_QUESTION_LEN);
  const qNorm = stripDiacritics(cleanQuestion).toLowerCase();

  if (OFF_TOPIC_RE.test(qNorm) && !SCIENCE_RE.test(qNorm)) {
    return buildOfflineFallback(cleanQuestion, params.experiment, params.telemetry);
  }

  try {
    const res = await fetch('/api/ai-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        experimentId: params.experiment.id,
        question: cleanQuestion,
        telemetry: params.telemetry
          ? {
              activeStep: params.telemetry.activeStep,
              readoutValue: params.telemetry.readoutValue.slice(0, 24),
              readoutUnit: params.telemetry.readoutUnit.slice(0, 24),
              stateText: params.telemetry.stateText.slice(0, 120),
              progress: Math.round(params.telemetry.progress * 100)
            }
          : null,
        history: params.history.slice(-6).map((h) => ({
          role: h.role,
          content: h.content.slice(0, 350)
        }))
      }),
      signal: params.signal
    });

    if (!res.ok) {
      return buildOfflineFallback(cleanQuestion, params.experiment, params.telemetry);
    }

    const data = (await res.json()) as Partial<AiReply>;
    if (!Array.isArray(data.segments) || data.segments.length === 0) {
      return buildOfflineFallback(cleanQuestion, params.experiment, params.telemetry);
    }

    return {
      segments: data.segments.slice(0, 4),
      answer: String(data.answer ?? data.segments.map((s) => s.text).join(' ')),
      emotion: data.emotion === 'happy' ? 'happy' : 'guiding',
      offTopic: Boolean(data.offTopic),
      isOfflineFallback: Boolean(data.isOfflineFallback),
      modelUsed: String(data.modelUsed ?? 'server-ai')
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') throw err;
    return buildOfflineFallback(cleanQuestion, params.experiment, params.telemetry);
  }
}
