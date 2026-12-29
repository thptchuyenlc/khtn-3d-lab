import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  FileText,
  LogIn,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Users
} from 'lucide-react';
import { EXPERIMENTS_INDEX, REPORT_SECTION_LABELS, SUBJECT_META } from '../data/experimentsIndex';
import type {
  Assignment,
  Classroom,
  ExperimentDetail,
  GradeLevel,
  ReportSectionKey,
  Submission,
  SubjectId,
  UserProfile
} from '../types/science';
import {
  createAssignment,
  createClassroom,
  deleteAssignmentCascade,
  deleteClassroomCascade,
  gradeStudentSubmission,
  joinClassroomByCode,
  listAssignmentsForUser,
  listClassesForUser,
  listSubmissionsForAssignment,
  listSubmissionsForStudent,
  saveStudentSubmission,
  type BackendMode
} from '../services/authAndStore';
import { LabViewport3D, type LabViewportHandle } from '../components/LabViewport3D';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Modal } from '../components/Modal';

const ALL_REPORT_SECTIONS: ReportSectionKey[] = ['objective', 'observation', 'explanation', 'conclusion'];

function formatViDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(d);
}

function defaultDueInput(): string {
  const d = new Date(Date.now() + 7 * 86400 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T21:00`;
}

function StudentWorkspace({
  student,
  assignment,
  initialSubmission,
  onBack,
  onSaved
}: {
  student: UserProfile;
  assignment: Assignment;
  initialSubmission: Submission | null;
  onBack: () => void;
  onSaved: (s: Submission) => void;
}) {
  const viewportRef = useRef<LabViewportHandle>(null);
  const [expDetail, setExpDetail] = useState<ExperimentDetail | null>(null);
  const [tableValues, setTableValues] = useState<Record<string, Record<string, string>>>(() => {
    const out: Record<string, Record<string, string>> = {};
    for (const r of assignment.table.rows) out[r.id] = { ...(initialSubmission?.tableValues[r.id] ?? {}) };
    return out;
  });
  const [calcAnswers, setCalcAnswers] = useState<Record<string, { steps: string; result: string }>>(() => {
    const out: Record<string, { steps: string; result: string }> = {};
    for (const c of assignment.calculations) {
      out[c.id] = initialSubmission?.calcAnswers[c.id] ?? { steps: '', result: '' };
    }
    return out;
  });
  const [report, setReport] = useState<Partial<Record<ReportSectionKey, string>>>(() => ({
    ...(initialSubmission?.report ?? {})
  }));
  const [snapshot, setSnapshot] = useState<string | undefined>(initialSubmission?.snapshotDataUrl);
  const [status, setStatus] = useState<Submission['status']>(initialSubmission?.status ?? 'draft');
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [exporting, setExporting] = useState(false);

  const isLocked = status === 'graded';

  useEffect(() => {
    let alive = true;
    import('../data/experimentDetails').then((mod) => {
      if (alive) setExpDetail(mod.getExperimentDetail(assignment.experimentId));
    });
    return () => {
      alive = false;
    };
  }, [assignment.experimentId]);

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const handleCapture = () => {
    const dataUrl = viewportRef.current?.captureSnapshot();
    if (!dataUrl) {
      setNotice({ ok: false, text: 'Không chụp được khung hình 3D. Hãy chờ mô hình nạp xong.' });
      return;
    }
    const kb = Math.round((dataUrl.length * 3) / 4 / 1024);
    setSnapshot(dataUrl);
    setIsDirty(true);
    setNotice({ ok: true, text: `Đã chụp ảnh thí nghiệm 3D dạng JPEG (~${kb} KB).` });
  };

  const handleSave = async (nextStatus: 'draft' | 'submitted') => {
    if (isLocked || saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const saved = await saveStudentSubmission(assignment, student, {
        status: nextStatus,
        tableValues,
        calcAnswers,
        report,
        snapshotDataUrl: snapshot
      });
      setStatus(saved.status);
      setSnapshot(saved.snapshotDataUrl);
      setIsDirty(false);
      onSaved(saved);
      setNotice({ ok: true, text: nextStatus === 'submitted' ? 'Đã nộp bài lên máy chủ thành công!' : 'Đã lưu nháp.' });
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'Không thể lưu bài.' });
    } finally {
      setSaving(false);
    }
  };

  const handleExportDocx = async () => {
    setExporting(true);
    setNotice(null);
    try {
      const { exportReportDocx } = await import('../services/exportReportDocx');
      const filename = await exportReportDocx({
        assignment,
        submission: {
          studentName: student.displayName,
          studentCode: student.userCode,
          studentUsername: student.username,
          studentSchool: student.school,
          studentClass: student.className || assignment.className,
          tableValues,
          calcAnswers,
          report,
          snapshotDataUrl: snapshot,
          score: initialSubmission?.score,
          feedback: initialSubmission?.feedback,
          submittedAt: initialSubmission?.submittedAt ?? new Date().toISOString()
        }
      });
      setNotice({ ok: true, text: `Đã tải xuống tệp Word: ${filename}` });
    } catch {
      setNotice({ ok: false, text: 'Không thể tạo tệp Word (.docx).' });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-canvas">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => (isDirty ? setConfirmLeaveOpen(true) : onBack())}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Quay lại
          </button>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-extrabold text-slate-900">{assignment.title}</h2>
            <p className="truncate text-[11px] font-semibold text-slate-500">
              {SUBJECT_META[assignment.subject].label} {assignment.grade} · {assignment.lessonCode}
              {isDirty ? ' · (Có thay đổi chưa lưu)' : ''}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={isLocked}
            onClick={handleCapture}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 text-xs font-bold text-blue-800 hover:bg-blue-100 disabled:opacity-50"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Chụp ảnh 3D</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportDocx()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{exporting ? 'Đang xuất…' : 'Xuất Word'}</span>
          </button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[0.48fr_0.52fr]">
        <div className="relative h-[320px] border-b border-slate-200 bg-slate-950 lg:h-full lg:border-b-0 lg:border-r">
          {expDetail ? (
            <LabViewport3D ref={viewportRef} experiment={expDetail} compact />
          ) : (
            <div className="flex h-full items-center justify-center text-xs font-bold text-slate-300">
              Đang nạp mô hình 3D…
            </div>
          )}
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5 lab-scroll">
            {status === 'graded' && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
                <p className="text-sm font-extrabold tabular-nums">
                  Điểm giáo viên chấm: {initialSubmission?.score ?? 0}/10
                </p>
                {initialSubmission?.feedback && (
                  <p className="mt-1 text-xs font-medium text-emerald-900">Nhận xét: {initialSubmission.feedback}</p>
                )}
              </div>
            )}

            {notice && (
              <div
                role="status"
                aria-live="polite"
                className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                  notice.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                {notice.text}
              </div>
            )}

            <section className="rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                I. Bảng số liệu đo từ thí nghiệm 3D
              </h3>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[420px] border-collapse text-xs">
                  <thead>
                    <tr>
                      {assignment.table.columns.map((c) => (
                        <th key={c.key} className="border border-slate-200 bg-slate-50 px-2.5 py-2 text-center font-bold text-slate-700">
                          {c.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {assignment.table.rows.map((r) => (
                      <tr key={r.id}>
                        {assignment.table.columns.map((c) => (
                          <td key={c.key} className="border border-slate-200 p-1 text-center">
                            {c.editable ? (
                              <input
                                type="text"
                                disabled={isLocked}
                                value={tableValues[r.id]?.[c.key] ?? r.cells[c.key] ?? ''}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  setTableValues((prev) => ({
                                    ...prev,
                                    [r.id]: { ...(prev[r.id] ?? {}), [c.key]: v }
                                  }));
                                  setIsDirty(true);
                                }}
                                placeholder="Nhập số liệu…"
                                className="h-8 w-full rounded-lg border border-transparent bg-slate-50 px-2 text-center font-mono text-xs font-semibold text-slate-900 focus:border-blue-500 focus:bg-white focus-visible:outline-none disabled:opacity-60"
                              />
                            ) : (
                              <span className="font-semibold text-slate-700">{r.cells[c.key] ?? ''}</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {assignment.calculations.length > 0 && (
              <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">II. Câu tính toán</h3>
                {assignment.calculations.map((calc, i) => (
                  <div key={calc.id} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <p className="text-xs font-bold text-slate-900">
                      {i + 1}. {calc.label}{' '}
                      {calc.formulaHint && <span className="font-mono text-slate-500">({calc.formulaHint})</span>}
                    </p>
                    <textarea
                      rows={2}
                      disabled={isLocked}
                      value={calcAnswers[calc.id]?.steps ?? ''}
                      onChange={(e) => {
                        const steps = e.target.value;
                        setCalcAnswers((prev) => ({
                          ...prev,
                          [calc.id]: { steps, result: prev[calc.id]?.result ?? '' }
                        }));
                        setIsDirty(true);
                      }}
                      placeholder="Trình bày các bước tính…"
                      className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs text-slate-900 focus:border-blue-500 focus-visible:outline-none disabled:opacity-60"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        disabled={isLocked}
                        value={calcAnswers[calc.id]?.result ?? ''}
                        onChange={(e) => {
                          const result = e.target.value;
                          setCalcAnswers((prev) => ({
                            ...prev,
                            [calc.id]: { steps: prev[calc.id]?.steps ?? '', result }
                          }));
                          setIsDirty(true);
                        }}
                        placeholder="Đáp số…"
                        className="h-9 w-44 rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-xs font-bold text-slate-900 focus:border-blue-500 focus-visible:outline-none disabled:opacity-60"
                      />
                      <span className="text-xs font-bold text-slate-600">{calc.unit}</span>
                    </div>
                  </div>
                ))}
              </section>
            )}

            <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">III. Báo cáo thực hành</h3>
              {assignment.reportSections.map((sec) => (
                <div key={sec}>
                  <label htmlFor={`rep-${sec}`} className="mb-1 block text-xs font-bold text-slate-800">
                    {REPORT_SECTION_LABELS[sec]}
                  </label>
                  <textarea
                    id={`rep-${sec}`}
                    rows={2}
                    disabled={isLocked}
                    value={report[sec] ?? ''}
                    onChange={(e) => {
                      setReport((prev) => ({ ...prev, [sec]: e.target.value }));
                      setIsDirty(true);
                    }}
                    placeholder={`Nhập ${REPORT_SECTION_LABELS[sec].toLowerCase()}…`}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/50 p-2.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus-visible:outline-none disabled:opacity-60"
                  />
                </div>
              ))}
            </section>

            {snapshot && (
              <section className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    IV. Ảnh chụp mô phỏng 3D đính kèm
                  </h3>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => {
                        setSnapshot(undefined);
                        setIsDirty(true);
                      }}
                      className="text-xs font-bold text-rose-600 hover:underline"
                    >
                      Xóa ảnh
                    </button>
                  )}
                </div>
                <img
                  src={snapshot}
                  alt="Ảnh chụp thí nghiệm 3D của học sinh"
                  width={480}
                  height={270}
                  className="mt-2.5 max-h-52 w-full rounded-xl border border-slate-200 bg-slate-950 object-contain"
                />
              </section>
            )}
          </div>

          {!isLocked && (
            <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-slate-200 bg-white px-4 py-3 safe-pb">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('draft')}
                className="inline-flex min-h-[40px] items-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
              >
                Lưu nháp
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('submitted')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-700 px-5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                {saving ? 'Đang nộp…' : 'Nộp bài'}
              </button>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmLeaveOpen}
        title="Rời khỏi bài đang làm?"
        message="Bạn có thay đổi chưa lưu nháp. Nếu quay lại ngay bây giờ, dữ liệu vừa nhập sẽ bị mất."
        confirmLabel="Rời đi không lưu"
        onConfirm={() => {
          setConfirmLeaveOpen(false);
          onBack();
        }}
        onCancel={() => setConfirmLeaveOpen(false)}
      />
    </div>
  );
}

export default function AssignmentsPage({
  profile,
  authReady,
  backendMode,
  onOpenAuth,
  onSwitchDemoRole
}: {
  profile: UserProfile | null;
  authReady: boolean;
  backendMode: BackendMode;
  onOpenAuth: () => void;
  onSwitchDemoRole: (role: 'student' | 'teacher') => void;
}) {
  const [teacherTab, setTeacherTab] = useState<'assign' | 'submissions' | 'classes'>('assign');
  const [studentTab, setStudentTab] = useState<'assigned' | 'classes'>('assigned');
  const [loading, setLoading] = useState(false);
  const [loadErr, setLoadErr] = useState('');

  const [classes, setClasses] = useState<Classroom[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [mySubmissions, setMySubmissions] = useState<Submission[]>([]);
  const [subsForAsg, setSubsForAsg] = useState<Submission[]>([]);

  const [joinCode, setJoinCode] = useState('');
  const [joinNotice, setJoinNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [workingAsg, setWorkingAsg] = useState<Assignment | null>(null);

  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState<GradeLevel>(9);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<
    { kind: 'class'; id: string; label: string } | { kind: 'assignment'; id: string; label: string } | null
  >(null);

  const [asgSubject, setAsgSubject] = useState<SubjectId>('physics');
  const [asgGrade, setAsgGrade] = useState<GradeLevel>(9);
  const matchingExperiments = useMemo(
    () => EXPERIMENTS_INDEX.filter((e) => e.subject === asgSubject && e.grade === asgGrade),
    [asgSubject, asgGrade]
  );
  const [asgExpId, setAsgExpId] = useState<string>('khtn9-ly-dinh-luat-ohm');
  const [asgClassId, setAsgClassId] = useState<string>('');
  const [asgTitle, setAsgTitle] = useState<string>('Thực hành Định luật Ohm');
  const [asgDue, setAsgDue] = useState<string>(defaultDueInput);
  const [asgReportSecs, setAsgReportSecs] = useState<ReportSectionKey[]>(ALL_REPORT_SECTIONS);
  const [asgNotice, setAsgNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const [selectedAsgForSubs, setSelectedAsgForSubs] = useState<string>('');
  const [gradingSub, setGradingSub] = useState<Submission | null>(null);
  const [gradeScore, setGradeScore] = useState('9');
  const [gradeFeedback, setGradeFeedback] = useState('');
  const [gradeErr, setGradeErr] = useState('');

  useEffect(() => {
    const first = matchingExperiments[0];
    if (first) {
      setAsgExpId(first.id);
      setAsgTitle(`Thực hành ${first.lessonCode}: ${first.title}`);
    } else {
      setAsgExpId('');
      setAsgTitle('');
    }
  }, [matchingExperiments]);

  const reloadAll = useCallback(async () => {
    if (!profile) {
      setClasses([]);
      setAssignments([]);
      setMySubmissions([]);
      return;
    }
    setLoading(true);
    setLoadErr('');
    try {
      const [clsList, asgList] = await Promise.all([
        listClassesForUser(profile),
        listAssignmentsForUser(profile)
      ]);
      setClasses(clsList);
      setAssignments(asgList);
      if (profile.role === 'student') {
        setMySubmissions(await listSubmissionsForStudent(profile.uid));
      }
    } catch (err) {
      setLoadErr(err instanceof Error ? err.message : 'Không thể tải dữ liệu.');
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    void reloadAll();
  }, [reloadAll]);

  useEffect(() => {
    if (classes.length > 0 && !classes.some((c) => c.id === asgClassId)) {
      setAsgClassId(classes[0].id);
    }
  }, [classes, asgClassId]);

  useEffect(() => {
    if (assignments.length > 0 && !assignments.some((a) => a.id === selectedAsgForSubs)) {
      setSelectedAsgForSubs(assignments[0].id);
    } else if (assignments.length === 0) {
      setSelectedAsgForSubs('');
    }
  }, [assignments, selectedAsgForSubs]);

  const reloadTeacherSubs = useCallback(async () => {
    if (!profile || profile.role !== 'teacher' || !selectedAsgForSubs) {
      setSubsForAsg([]);
      return;
    }
    try {
      setSubsForAsg(await listSubmissionsForAssignment(selectedAsgForSubs));
    } catch {
      setSubsForAsg([]);
    }
  }, [profile, selectedAsgForSubs]);

  useEffect(() => {
    void reloadTeacherSubs();
  }, [reloadTeacherSubs]);

  if (!authReady) {
    return (
      <div className="flex h-full items-center justify-center text-xs font-bold text-slate-500">
        Đang kiểm tra kết nối máy chủ…
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
          <h1 className="text-lg font-extrabold text-slate-900">Bài tập Thực hành 3D</h1>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Đăng nhập bằng tài khoản Học sinh hoặc Giáo viên để nhận bài, chụp ảnh 3D, nộp bài tập trung và chấm điểm trên máy chủ{' '}
            <strong>{backendMode === 'server-sqlite' ? 'SQLite cục bộ' : 'Demo'}</strong>.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-slate-900 px-5 text-xs font-bold text-white hover:bg-slate-800"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Đăng nhập / Đăng ký
            </button>
          </div>
          <div className="mt-4 flex justify-center gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => onSwitchDemoRole('student')}
              className="min-h-[36px] rounded-xl border border-blue-200 bg-blue-50 px-3.5 text-xs font-bold text-blue-800 hover:bg-blue-100"
            >
              Vào nhanh HS mẫu
            </button>
            <button
              type="button"
              onClick={() => onSwitchDemoRole('teacher')}
              className="min-h-[36px] rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
            >
              Vào nhanh GV mẫu
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (profile.role === 'student' && workingAsg) {
    const existing = mySubmissions.find((s) => s.assignmentId === workingAsg.id) ?? null;
    return (
      <StudentWorkspace
        student={profile}
        assignment={workingAsg}
        initialSubmission={existing}
        onBack={() => {
          setWorkingAsg(null);
          void reloadAll();
        }}
        onSaved={() => void reloadAll()}
      />
    );
  }

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setAsgNotice(null);
    if (!asgExpId) {
      setAsgNotice({ ok: false, text: 'Môn và khối lớp này chưa có thí nghiệm 3D phù hợp.' });
      return;
    }
    const cls = classes.find((c) => c.id === asgClassId);
    if (!cls) {
      setAsgNotice({ ok: false, text: 'Hãy tạo ít nhất một lớp học trước khi giao bài.' });
      return;
    }
    try {
      const mod = await import('../data/experimentDetails');
      const detail = mod.getExperimentDetail(asgExpId);
      await createAssignment(profile, {
        title: asgTitle.trim() || `${detail.lessonCode}: ${detail.title}`,
        classId: cls.id,
        className: cls.name,
        experimentId: detail.id,
        subject: detail.subject,
        grade: detail.grade,
        lessonCode: detail.lessonCode,
        dueAt: asgDue,
        table: detail.defaultReportTable,
        calculations: detail.defaultCalculations,
        reportSections: asgReportSecs.length > 0 ? asgReportSecs : ['conclusion']
      });
      setAsgNotice({ ok: true, text: `Đã giao bài tập 3D tới Lớp ${cls.name}!` });
      await reloadAll();
      setTeacherTab('submissions');
    } catch (err) {
      setAsgNotice({ ok: false, text: err instanceof Error ? err.message : 'Không thể giao bài.' });
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createClassroom(profile, newClassName, newClassGrade);
      setNewClassName('');
      await reloadAll();
    } catch (err) {
      setLoadErr(err instanceof Error ? err.message : 'Không thể tạo lớp.');
    }
  };

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinNotice(null);
    try {
      const cls = await joinClassroomByCode(profile, joinCode);
      setJoinCode('');
      setJoinNotice({ ok: true, text: `Đã tham gia Lớp ${cls.name} (Khối ${cls.grade})!` });
      await reloadAll();
    } catch (err) {
      setJoinNotice({ ok: false, text: err instanceof Error ? err.message : 'Không thể tham gia lớp.' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    try {
      if (confirmDelete.kind === 'class') await deleteClassroomCascade(profile, confirmDelete.id);
      else await deleteAssignmentCascade(profile, confirmDelete.id);
      setConfirmDelete(null);
      await reloadAll();
    } catch (err) {
      setLoadErr(err instanceof Error ? err.message : 'Không thể xóa.');
      setConfirmDelete(null);
    }
  };

  const handleSaveGrade = async () => {
    if (!gradingSub) return;
    setGradeErr('');
    try {
      await gradeStudentSubmission(profile, gradingSub.id, Number(gradeScore), gradeFeedback);
      setGradingSub(null);
      await reloadTeacherSubs();
    } catch (err) {
      setGradeErr(err instanceof Error ? err.message : 'Điểm không hợp lệ.');
    }
  };

  const activeAsgObj = assignments.find((a) => a.id === selectedAsgForSubs) ?? null;

  return (
    <div className="h-full overflow-y-auto px-4 py-6 sm:px-6 lab-scroll">
      <div className="mx-auto max-w-[1160px] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900 px-5 py-4 text-white shadow-sm">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-extrabold tracking-tight sm:text-xl">
                {profile.role === 'teacher' ? 'Quản lý Lớp học & Giao bài 3D' : 'Bài tập Thực hành 3D được giao'}
              </h1>
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-300">
                {backendMode === 'server-sqlite' ? 'Máy chủ SQLite nội bộ' : 'Chế độ Demo cục bộ'}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-300">
              {profile.displayName} · <span className="font-mono">{profile.userCode}</span> · @{profile.username}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void reloadAll()}
              aria-label="Làm mới dữ liệu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-white/10 text-white hover:bg-white/20"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onSwitchDemoRole(profile.role === 'teacher' ? 'student' : 'teacher')}
              className="min-h-[36px] rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20"
            >
              Chuyển nhanh {profile.role === 'teacher' ? 'HS mẫu' : 'GV mẫu'}
            </button>
          </div>
        </div>

        {loadErr && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-800">
            {loadErr}
          </div>
        )}

        {profile.role === 'teacher' ? (
          <div className="inline-flex gap-1 rounded-xl border border-slate-200 bg-white p-1">
            {(
              [
                ['assign', 'Giao bài mới', Send],
                ['submissions', 'Bài nộp & Chấm điểm', ClipboardCheck],
                ['classes', 'Quản lý lớp học', Users]
              ] as const
            ).map(([k, lbl, Icon]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTeacherTab(k)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-colors ${
                  teacherTab === k ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lbl}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="inline-flex gap-1 rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setStudentTab('assigned')}
              className={`min-h-[36px] rounded-lg px-4 text-xs font-bold ${
                studentTab === 'assigned' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Bài được giao ({assignments.length})
            </button>
            <button
              type="button"
              onClick={() => setStudentTab('classes')}
              className={`min-h-[36px] rounded-lg px-4 text-xs font-bold ${
                studentTab === 'classes' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Lớp của tôi ({classes.length})
            </button>
          </div>
        )}

        {profile.role === 'teacher' && teacherTab === 'assign' && (
          <form onSubmit={(e) => void handleCreateAssignment(e)} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              <div>
                <label htmlFor="asg-sub" className="mb-1 block text-xs font-bold text-slate-700">Phân môn</label>
                <select
                  id="asg-sub"
                  value={asgSubject}
                  onChange={(e) => setAsgSubject(e.target.value as SubjectId)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-900"
                >
                  <option value="physics">Vật lí</option>
                  <option value="chemistry">Hóa học</option>
                  <option value="biology">Sinh học</option>
                </select>
              </div>
              <div>
                <label htmlFor="asg-grade" className="mb-1 block text-xs font-bold text-slate-700">Khối lớp</label>
                <select
                  id="asg-grade"
                  value={asgGrade}
                  onChange={(e) => setAsgGrade(Number(e.target.value) as GradeLevel)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-900"
                >
                  {[6, 7, 8, 9].map((g) => (
                    <option key={g} value={g}>Khối {g}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="asg-cls" className="mb-1 block text-xs font-bold text-slate-700">Giao cho lớp</label>
                <select
                  id="asg-cls"
                  value={asgClassId}
                  onChange={(e) => setAsgClassId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-900"
                >
                  {classes.length === 0 ? (
                    <option value="">Chưa có lớp học</option>
                  ) : (
                    classes.map((c) => (
                      <option key={c.id} value={c.id}>Lớp {c.name} (Khối {c.grade})</option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              <div>
                <label htmlFor="asg-exp" className="mb-1 block text-xs font-bold text-slate-700">Bài thí nghiệm 3D</label>
                <select
                  id="asg-exp"
                  value={asgExpId}
                  onChange={(e) => {
                    setAsgExpId(e.target.value);
                    const found = matchingExperiments.find((m) => m.id === e.target.value);
                    if (found) setAsgTitle(`Thực hành ${found.lessonCode}: ${found.title}`);
                  }}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-900"
                >
                  {matchingExperiments.length === 0 ? (
                    <option value="">Không có thí nghiệm cho môn/khối này</option>
                  ) : (
                    matchingExperiments.map((e) => (
                      <option key={e.id} value={e.id}>{e.lessonCode} — {e.title}</option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label htmlFor="asg-title" className="mb-1 block text-xs font-bold text-slate-700">Tiêu đề bài tập</label>
                <input
                  id="asg-title"
                  type="text"
                  required
                  value={asgTitle}
                  onChange={(e) => setAsgTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="asg-due" className="mb-1 block text-xs font-bold text-slate-700">Hạn nộp</label>
                <input
                  id="asg-due"
                  type="datetime-local"
                  required
                  value={asgDue}
                  onChange={(e) => setAsgDue(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900"
                />
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold text-slate-700">Các mục học sinh cần viết báo cáo:</p>
              <div className="flex flex-wrap gap-2">
                {ALL_REPORT_SECTIONS.map((sec) => {
                  const checked = asgReportSecs.includes(sec);
                  return (
                    <label
                      key={sec}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
                        checked ? 'border-blue-600 bg-blue-50 text-blue-900' : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setAsgReportSecs((prev) =>
                            prev.includes(sec) ? prev.filter((x) => x !== sec) : [...prev, sec]
                          )
                        }
                        className="h-4 w-4 accent-blue-700"
                      />
                      <span>{REPORT_SECTION_LABELS[sec]}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {asgNotice && (
              <p className={`rounded-xl px-3.5 py-2 text-xs font-bold ${asgNotice.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                {asgNotice.text}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!asgExpId || classes.length === 0}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-blue-700 px-5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Giao bài tập 3D
              </button>
            </div>
          </form>
        )}

        {profile.role === 'teacher' && teacherTab === 'submissions' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="min-w-[240px] flex-1">
                <label htmlFor="sub-select" className="mb-1 block text-xs font-bold text-slate-700">Chọn bài tập đã giao</label>
                <select
                  id="sub-select"
                  value={selectedAsgForSubs}
                  onChange={(e) => setSelectedAsgForSubs(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-900"
                >
                  {assignments.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title} (Lớp {a.className})
                    </option>
                  ))}
                </select>
              </div>
              {activeAsgObj && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete({ kind: 'assignment', id: activeAsgObj.id, label: activeAsgObj.title })}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Xóa bài tập
                </button>
              )}
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Học sinh</th>
                    <th className="px-4 py-3">Mã HS</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Điểm</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subsForAsg.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        Chưa có học sinh nào nộp bài này.
                      </td>
                    </tr>
                  ) : (
                    subsForAsg.map((sub) => (
                      <tr key={sub.id}>
                        <td className="px-4 py-3 font-bold text-slate-900">{sub.studentName}</td>
                        <td className="px-4 py-3 font-mono text-blue-800">{sub.studentCode}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              sub.status === 'graded'
                                ? 'bg-emerald-100 text-emerald-800'
                                : sub.status === 'submitted'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {sub.status === 'graded' ? 'Đã chấm' : sub.status === 'submitted' ? 'Đã nộp' : 'Bản nháp'}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono font-extrabold text-emerald-700 tabular-nums">
                          {typeof sub.score === 'number' ? `${sub.score}/10` : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setGradingSub(sub);
                              setGradeScore(typeof sub.score === 'number' ? String(sub.score) : '9');
                              setGradeFeedback(sub.feedback ?? '');
                              setGradeErr('');
                            }}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-slate-900 px-3 text-[11px] font-bold text-white hover:bg-slate-800"
                          >
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            Xem & Chấm điểm
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {profile.role === 'teacher' && teacherTab === 'classes' && (
          <div className="space-y-4">
            <form onSubmit={(e) => void handleCreateClass(e)} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-[1.5fr_0.8fr_auto] sm:items-end">
              <div>
                <label htmlFor="cls-name" className="mb-1 block text-xs font-bold text-slate-700">Tên lớp mới</label>
                <input
                  id="cls-name"
                  type="text"
                  required
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="Ví dụ: 8B…"
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="cls-grade" className="mb-1 block text-xs font-bold text-slate-700">Khối</label>
                <select
                  id="cls-grade"
                  value={newClassGrade}
                  onChange={(e) => setNewClassGrade(Number(e.target.value) as GradeLevel)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-900"
                >
                  {[6, 7, 8, 9].map((g) => (
                    <option key={g} value={g}>Khối {g}</option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tạo lớp
              </button>
            </form>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {classes.map((cls) => (
                <div key={cls.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">Lớp {cls.name}</h3>
                      <p className="text-xs font-medium text-slate-500">
                        Khối {cls.grade} · {cls.studentIds.length} học sinh
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(cls.joinCode);
                          setCopiedId(cls.id);
                          window.setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 font-mono text-xs font-bold text-blue-800"
                      >
                        <span>{cls.joinCode}</span>
                        {copiedId === cls.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        aria-label={`Xóa lớp ${cls.name}`}
                        onClick={() => setConfirmDelete({ kind: 'class', id: cls.id, label: `Lớp ${cls.name}` })}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {profile.role === 'student' && studentTab === 'assigned' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {assignments.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600">
                Chưa có bài tập nào. Hãy sang mục <strong>Lớp của tôi</strong> nhập mã lớp <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-bold">KHTN9A</code>.
              </div>
            ) : (
              assignments.map((asg) => {
                const sub = mySubmissions.find((s) => s.assignmentId === asg.id);
                const statusBadge =
                  sub?.status === 'graded'
                    ? { text: `Đã chấm: ${sub.score}/10`, cls: 'bg-emerald-100 text-emerald-800' }
                    : sub?.status === 'submitted'
                      ? { text: 'Đã nộp', cls: 'bg-blue-100 text-blue-800' }
                      : sub?.status === 'draft'
                        ? { text: 'Đang làm nháp', cls: 'bg-amber-100 text-amber-800' }
                        : { text: 'Chưa làm', cls: 'bg-slate-100 text-slate-600' };

                return (
                  <div key={asg.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${SUBJECT_META[asg.subject].badgeCls}`}>
                          {SUBJECT_META[asg.subject].label} · Khối {asg.grade}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusBadge.cls}`}>
                          {statusBadge.text}
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-base font-extrabold text-slate-900">{asg.title}</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {asg.lessonCode} · Lớp {asg.className} · GV: {asg.teacherName}
                      </p>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-[11px] font-semibold text-slate-500">Hạn: {formatViDate(asg.dueAt)}</span>
                      <button
                        type="button"
                        onClick={() => setWorkingAsg(asg)}
                        className="min-h-[36px] rounded-xl bg-blue-700 px-4 text-xs font-bold text-white hover:bg-blue-800"
                      >
                        {sub?.status === 'graded' ? 'Xem kết quả' : 'Mở phòng Lab 3D làm bài'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {profile.role === 'student' && studentTab === 'classes' && (
          <div className="space-y-4">
            <form onSubmit={(e) => void handleJoinClass(e)} className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label htmlFor="join-code" className="mb-1 block text-xs font-bold text-slate-700">
                  Nhập mã lớp 6 ký tự (ví dụ: KHTN9A)
                </label>
                <input
                  id="join-code"
                  type="text"
                  required
                  spellCheck={false}
                  autoComplete="off"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="KHTN9A"
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm font-bold uppercase text-slate-900"
                />
              </div>
              <button
                type="submit"
                className="min-h-[40px] rounded-xl bg-emerald-700 px-5 text-xs font-bold text-white hover:bg-emerald-800"
              >
                Tham gia lớp
              </button>
            </form>

            {joinNotice && (
              <p className={`rounded-xl px-3.5 py-2.5 text-xs font-bold ${joinNotice.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                {joinNotice.text}
              </p>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {classes.map((c) => (
                <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-extrabold text-slate-900">Lớp {c.name}</h3>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                      {c.joinCode}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">Khối {c.grade} · GV: {c.teacherName}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(gradingSub && activeAsgObj)}
        onClose={() => setGradingSub(null)}
        title={gradingSub ? `Bài làm của ${gradingSub.studentName}` : ''}
        subtitle={gradingSub ? `${gradingSub.studentCode} · Lớp ${gradingSub.studentClass}` : ''}
      >
        {gradingSub && activeAsgObj && (
          <div className="space-y-4 text-xs">
            {gradingSub.snapshotDataUrl && (
              <div>
                <p className="mb-1.5 font-bold uppercase text-slate-500">Ảnh chụp mô phỏng 3D:</p>
                <img
                  src={gradingSub.snapshotDataUrl}
                  alt="Ảnh chụp thí nghiệm 3D của học sinh"
                  width={480}
                  height={270}
                  className="max-h-56 w-full rounded-xl border border-slate-200 bg-slate-950 object-contain"
                />
              </div>
            )}

            <div className="space-y-2">
              <p className="font-bold uppercase text-slate-500">Báo cáo học sinh:</p>
              {activeAsgObj.reportSections.map((sec) => (
                <div key={sec} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="font-bold text-slate-900">{REPORT_SECTION_LABELS[sec]}</p>
                  <p className="mt-1 whitespace-pre-wrap text-slate-700">{gradingSub.report[sec] || '—'}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:grid-cols-[120px_1fr]">
              <div>
                <label htmlFor="gr-score" className="mb-1 block font-bold text-emerald-950">Điểm (0–10)</label>
                <input
                  id="gr-score"
                  type="number"
                  min={0}
                  max={10}
                  step={0.25}
                  value={gradeScore}
                  onChange={(e) => setGradeScore(e.target.value)}
                  className="h-10 w-full rounded-xl border border-emerald-300 bg-white px-3 font-mono text-sm font-bold text-emerald-900"
                />
              </div>
              <div>
                <label htmlFor="gr-fb" className="mb-1 block font-bold text-emerald-950">Nhận xét của giáo viên</label>
                <input
                  id="gr-fb"
                  type="text"
                  value={gradeFeedback}
                  onChange={(e) => setGradeFeedback(e.target.value)}
                  placeholder="Số liệu chính xác, báo cáo rõ ràng…"
                  className="h-10 w-full rounded-xl border border-emerald-300 bg-white px-3 text-xs font-semibold text-slate-900"
                />
              </div>
            </div>

            {gradeErr && <p className="font-bold text-rose-700">{gradeErr}</p>}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={async () => {
                  const { exportReportDocx } = await import('../services/exportReportDocx');
                  await exportReportDocx({ assignment: activeAsgObj, submission: gradingSub });
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 font-bold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Xuất Word (.docx)
              </button>
              <button
                type="button"
                onClick={() => void handleSaveGrade()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-700 px-5 font-bold text-white hover:bg-emerald-800"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Lưu điểm
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={confirmDelete?.kind === 'class' ? 'Xác nhận xóa lớp học?' : 'Xác nhận xóa bài tập?'}
        message={`Hành động này sẽ xóa vĩnh viễn "${confirmDelete?.label ?? ''}" cùng toàn bộ bài nộp và ảnh chụp 3D liên quan.`}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
