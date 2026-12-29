export type SubjectId = 'physics' | 'chemistry' | 'biology';
export type GradeLevel = 6 | 7 | 8 | 9;
export type StepId = 'a' | 'b' | 'c';
export type ToneId = 'blue' | 'amber' | 'orange' | 'teal' | 'emerald';

export interface ExperimentMeta {
  id: string;
  grade: GradeLevel;
  subject: SubjectId;
  lessonCode: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  highlightFormula: string;
  tags: string[];
}

export interface ExperimentReading {
  id: StepId;
  shortLabel: string;
  label: string;
  valueLabel: string;
  stateLabel: string;
  caption: string;
}

export interface ExperimentEquation {
  label: string;
  tex: string;
}

export interface LegendItem {
  id: string;
  swatch: string;
  formulaTex: string;
  note: string;
}

export interface StoryboardBeat {
  timeRange: string;
  title: string;
  narration: string;
  stepId: StepId;
  visualCue: string;
}

export interface SliderControlSpec {
  type: 'slider';
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export interface SelectControlSpec {
  type: 'select';
  key: string;
  label: string;
  options: { value: string; label: string }[];
  defaultValue: string;
}

export interface ToggleControlSpec {
  type: 'toggle';
  key: string;
  label: string;
  onLabel: string;
  offLabel: string;
  defaultValue: boolean;
}

export type LabControlSpec = SliderControlSpec | SelectControlSpec | ToggleControlSpec;

export interface ExperimentDetail extends ExperimentMeta {
  shortParagraph: string;
  conclusionParagraph: string;
  equipment: string[];
  readings: ExperimentReading[];
  equations: ExperimentEquation[];
  legend?: LegendItem[];
  controls: LabControlSpec[];
  storyboard: StoryboardBeat[];
  defaultReportTable: {
    columns: { key: string; label: string; editable: boolean }[];
    rows: { id: string; cells: Record<string, string> }[];
  };
  defaultCalculations: {
    id: string;
    label: string;
    formulaHint: string;
    unit: string;
  }[];
}

export interface LabTelemetry {
  activeStep: StepId;
  readoutValue: string;
  readoutUnit: string;
  readoutTone: ToneId;
  secondaryMetric?: string;
  stateText: string;
  statusSubtitle: string;
  phaseIndex: 1 | 2 | 3;
  progress: number;
  autoPlayStatus: 'idle' | 'running' | 'paused' | 'completed';
  isPaused: boolean;
  params?: Record<string, number | string | boolean>;
}

export type CameraPreset = 'overview' | 'closeup' | 'top';

export interface SceneController {
  setStep(step: StepId, instant?: boolean): void;
  setParam(key: string, value: number | string | boolean): void;
  toggleAutoPlay(): void;
  reset(): void;
  setCameraPreset(preset: CameraPreset): void;
  captureSnapshot(maxWidth?: number): string | null;
  dispose(): void;
}

export interface QuizQuestion {
  id: string;
  q: string;
  options: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface QuizLesson {
  id: string;
  experimentId: string;
  grade: GradeLevel;
  subject: SubjectId;
  lessonCode: string;
  title: string;
  chapter: string;
  questions: QuizQuestion[];
}

export interface QuizBankData {
  version: number;
  source: string;
  lessons: QuizLesson[];
}

export interface IslandDef {
  id: string;
  subject: SubjectId;
  topicKey: string;
  name: string;
  levelLabel: string;
  themeColor: string;
  accentHex: string;
  grades: GradeLevel[];
  keywords: string[];
}

export interface IslandQuestion {
  id: string;
  subject: SubjectId;
  grade: GradeLevel;
  lessonCode: string;
  lessonTitle: string;
  q: string;
  options: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
  explanation: string;
}

export type UserRole = 'student' | 'teacher';

export interface UserProfile {
  uid: string;
  userCode: string;
  username: string;
  email: string;
  displayName: string;
  role: UserRole;
  school: string;
  className: string;
  createdAt: string;
}

export interface StudentRef {
  uid: string;
  userCode: string;
  username: string;
  displayName: string;
  school: string;
  className: string;
}

export interface Classroom {
  id: string;
  name: string;
  grade: GradeLevel;
  joinCode: string;
  teacherId: string;
  teacherName: string;
  studentIds: string[];
  students: StudentRef[];
  createdAt: string;
}

export type ReportSectionKey = 'objective' | 'observation' | 'explanation' | 'conclusion';

export interface Assignment {
  id: string;
  title: string;
  teacherId: string;
  teacherName: string;
  classId: string;
  className: string;
  experimentId: string;
  subject: SubjectId;
  grade: GradeLevel;
  lessonCode: string;
  dueAt: string;
  table: {
    columns: { key: string; label: string; editable: boolean }[];
    rows: { id: string; cells: Record<string, string> }[];
  };
  calculations: {
    id: string;
    label: string;
    formulaHint: string;
    unit: string;
  }[];
  reportSections: ReportSectionKey[];
  createdAt: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  classId: string;
  studentId: string;
  studentCode: string;
  studentUsername: string;
  studentName: string;
  studentSchool: string;
  studentClass: string;
  status: 'draft' | 'submitted' | 'graded';
  tableValues: Record<string, Record<string, string>>;
  calcAnswers: Record<string, { steps: string; result: string }>;
  report: Partial<Record<ReportSectionKey, string>>;
  snapshotDataUrl?: string;
  score?: number;
  feedback?: string;
  submittedAt?: string;
  gradedAt?: string;
  updatedAt: string;
}

export interface AiSegment {
  stage: 'intro' | 'steps' | 'data' | 'check';
  label: string;
  text: string;
}

export interface AiReply {
  segments: AiSegment[];
  answer: string;
  emotion: 'happy' | 'guiding';
  offTopic: boolean;
  isOfflineFallback: boolean;
  modelUsed: string;
}
