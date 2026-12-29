import type { Assignment, Classroom, GradeLevel, Submission, UserProfile, UserRole } from '../types/science';
import { EXPERIMENTS_INDEX } from '../data/experimentsIndex';

const STORAGE_KEY = 'khoahoc3d_demo_store_v1';
const MAX_SNAPSHOT_CHARS = 350_000;

export type BackendMode = 'server-sqlite' | 'local-demo';

let detectedMode: BackendMode | null = null;

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init
  });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    // non-json response
  }
  if (!res.ok) {
    throw new Error(typeof json.error === 'string' ? json.error : `Lỗi máy chủ (HTTP ${res.status})`);
  }
  return json as T;
}

export async function detectBackendMode(): Promise<BackendMode> {
  if (detectedMode) return detectedMode;
  try {
    const res = await fetch('/api/health', { credentials: 'include' });
    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean; mode?: string };
      if (data.ok && data.mode === 'self-hosted-sqlite') {
        detectedMode = 'server-sqlite';
        return detectedMode;
      }
    }
  } catch {
    // fallback to local demo
  }
  detectedMode = 'local-demo';
  return detectedMode;
}

export function getBackendModeSync(): BackendMode {
  return detectedMode ?? 'local-demo';
}

// ============================================================================
// Local Demo Fallback Store (used only when no Node+SQLite backend is running)
// ============================================================================
interface DemoStoreData {
  activeUid: string | null;
  users: UserProfile[];
  classes: Classroom[];
  assignments: Assignment[];
  submissions: Submission[];
}

function randomCode(len: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => chars[b % chars.length]).join('');
}

function createInitialDemoData(): DemoStoreData {
  const now = new Date().toISOString();
  const due = new Date(Date.now() + 7 * 86400 * 1000).toISOString();

  const teacher: UserProfile = {
    uid: 'demo-teacher-1',
    userCode: 'KH-GV0001',
    username: 'giaovien',
    email: 'giaovien@demo.khoahoc3d.local',
    displayName: 'Giáo viên KHTN (Demo)',
    role: 'teacher',
    school: 'THCS Thực hành KHTN',
    className: 'Tổ Khoa học tự nhiên',
    createdAt: now
  };
  const student: UserProfile = {
    uid: 'demo-student-1',
    userCode: 'KH-HS0001',
    username: 'hocsinh',
    email: 'hocsinh@demo.khoahoc3d.local',
    displayName: 'Nguyễn An (HS 9A)',
    role: 'student',
    school: 'THCS Thực hành KHTN',
    className: '9A',
    createdAt: now
  };
  const sampleClass: Classroom = {
    id: 'cls-demo-9a',
    name: '9A',
    grade: 9,
    joinCode: 'KHTN9A',
    teacherId: teacher.uid,
    teacherName: teacher.displayName,
    studentIds: [student.uid],
    students: [
      {
        uid: student.uid,
        userCode: student.userCode,
        username: student.username,
        displayName: student.displayName,
        school: student.school,
        className: student.className
      }
    ],
    createdAt: now
  };
  const sampleAssignment: Assignment = {
    id: 'asg-demo-ohm',
    title: 'Thực hành Định luật Ohm — Đo I theo U và R',
    teacherId: teacher.uid,
    teacherName: teacher.displayName,
    classId: sampleClass.id,
    className: sampleClass.name,
    experimentId: 'khtn9-ly-dinh-luat-ohm',
    subject: 'physics',
    grade: 9,
    lessonCode: 'Bài 11',
    dueAt: due,
    table: {
      columns: [
        { key: 'trial', label: 'Lần đo', editable: false },
        { key: 'u', label: 'U (V)', editable: true },
        { key: 'r', label: 'R (Ω)', editable: true },
        { key: 'i', label: 'I (A)', editable: true }
      ],
      rows: [
        { id: 'r1', cells: { trial: 'Lần 1', u: '3,0', r: '15', i: '' } },
        { id: 'r2', cells: { trial: 'Lần 2', u: '6,0', r: '15', i: '' } },
        { id: 'r3', cells: { trial: 'Lần 3', u: '9,0', r: '10', i: '' } }
      ]
    },
    calculations: [{ id: 'c1', label: 'Tính công suất điện ở lần đo 3', formulaHint: 'P = U · I', unit: 'W' }],
    reportSections: ['objective', 'observation', 'explanation', 'conclusion'],
    createdAt: now
  };

  return {
    activeUid: student.uid,
    users: [teacher, student],
    classes: [sampleClass],
    assignments: [sampleAssignment],
    submissions: []
  };
}

function loadDemoStore(): DemoStoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DemoStoreData;
  } catch {
    // ignore
  }
  const initial = createInitialDemoData();
  saveDemoStore(initial);
  return initial;
}

function saveDemoStore(data: DemoStoreData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    throw new Error('Bộ nhớ trình duyệt đã đầy — hãy xóa bớt dữ liệu cũ.');
  }
}

// ============================================================================
// Unified Async API (Server SQLite if available, else Local Demo)
// ============================================================================
export async function fetchCurrentUser(): Promise<{ user: UserProfile | null; mode: BackendMode }> {
  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    const data = await apiRequest<{ user: UserProfile | null }>('/api/auth/me');
    return { user: data.user, mode };
  }
  const store = loadDemoStore();
  const user = store.activeUid ? store.users.find((u) => u.uid === store.activeUid) ?? null : null;
  return { user, mode };
}

export async function loginAccount(identifier: string, password: string): Promise<UserProfile> {
  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    const data = await apiRequest<{ user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password })
    });
    return data.user;
  }
  const store = loadDemoStore();
  const idLow = identifier.trim().toLowerCase();
  const found = store.users.find((u) => u.username.toLowerCase() === idLow || u.email.toLowerCase() === idLow);
  if (!found) throw new Error('Không tìm thấy tài khoản (dùng "giaovien" hoặc "hocsinh").');
  store.activeUid = found.uid;
  saveDemoStore(store);
  return found;
}

export async function registerAccount(input: {
  displayName: string;
  username: string;
  email: string;
  password: string;
  role: UserRole;
  school: string;
  className: string;
  teacherInviteCode?: string;
}): Promise<UserProfile> {
  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    const data = await apiRequest<{ user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(input)
    });
    return data.user;
  }
  const store = loadDemoStore();
  const cleanUser = input.username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 24);
  if (cleanUser.length < 3) throw new Error('Tên đăng nhập cần tối thiểu 3 ký tự.');
  if (store.users.some((u) => u.username === cleanUser)) throw new Error('Tên đăng nhập đã tồn tại.');
  const profile: UserProfile = {
    uid: `demo-${Date.now()}`,
    userCode: `KH-${randomCode(6)}`,
    username: cleanUser,
    email: input.email.trim() || `${cleanUser}@demo.local`,
    displayName: input.displayName.trim() || cleanUser,
    role: 'student',
    school: input.school.trim(),
    className: input.className.trim(),
    createdAt: new Date().toISOString()
  };
  store.users.push(profile);
  store.activeUid = profile.uid;
  saveDemoStore(store);
  return profile;
}

export async function logoutAccount(): Promise<void> {
  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    return;
  }
  const store = loadDemoStore();
  store.activeUid = null;
  saveDemoStore(store);
}

export async function quickDemoLogin(role: 'student' | 'teacher'): Promise<UserProfile> {
  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    return loginAccount(
      role === 'teacher' ? 'giaovien' : 'hocsinh',
      role === 'teacher' ? 'GiaoVien@123' : 'HocSinh@123'
    );
  }
  const store = loadDemoStore();
  const target = store.users.find((u) => u.role === role) ?? store.users[0];
  store.activeUid = target.uid;
  saveDemoStore(store);
  return target;
}

export async function listClassesForUser(profile: UserProfile): Promise<Classroom[]> {
  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    const data = await apiRequest<{ classes: Classroom[] }>('/api/classes');
    return data.classes;
  }
  const store = loadDemoStore();
  return profile.role === 'teacher'
    ? store.classes.filter((c) => c.teacherId === profile.uid)
    : store.classes.filter((c) => c.studentIds.includes(profile.uid));
}

export async function createClassroom(teacher: UserProfile, name: string, grade: GradeLevel): Promise<Classroom> {
  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    const data = await apiRequest<{ classroom: Classroom }>('/api/classes', {
      method: 'POST',
      body: JSON.stringify({ name, grade })
    });
    return data.classroom;
  }
  if (teacher.role !== 'teacher') throw new Error('Chỉ tài khoản giáo viên mới được tạo lớp.');
  const store = loadDemoStore();
  const cls: Classroom = {
    id: `cls-${Date.now()}`,
    name: name.trim(),
    grade,
    joinCode: randomCode(6),
    teacherId: teacher.uid,
    teacherName: teacher.displayName,
    studentIds: [],
    students: [],
    createdAt: new Date().toISOString()
  };
  store.classes.unshift(cls);
  saveDemoStore(store);
  return cls;
}

export async function deleteClassroomCascade(teacher: UserProfile, classId: string): Promise<void> {
  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    await apiRequest(`/api/classes/${encodeURIComponent(classId)}`, { method: 'DELETE' });
    return;
  }
  const store = loadDemoStore();
  const affected = new Set(store.assignments.filter((a) => a.classId === classId).map((a) => a.id));
  store.classes = store.classes.filter((c) => !(c.id === classId && c.teacherId === teacher.uid));
  store.assignments = store.assignments.filter((a) => a.classId !== classId);
  store.submissions = store.submissions.filter((s) => !affected.has(s.assignmentId));
  saveDemoStore(store);
}

export async function joinClassroomByCode(student: UserProfile, joinCode: string): Promise<Classroom> {
  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    const data = await apiRequest<{ classroom: Classroom }>('/api/classes/join', {
      method: 'POST',
      body: JSON.stringify({ joinCode })
    });
    return data.classroom;
  }
  const code = joinCode.trim().toUpperCase();
  const store = loadDemoStore();
  const cls = store.classes.find((c) => c.joinCode === code);
  if (!cls) throw new Error(`Không tìm thấy lớp học với mã "${code}".`);
  if (!cls.studentIds.includes(student.uid)) {
    cls.studentIds.push(student.uid);
    cls.students.push({
      uid: student.uid,
      userCode: student.userCode,
      username: student.username,
      displayName: student.displayName,
      school: student.school,
      className: student.className
    });
    saveDemoStore(store);
  }
  return cls;
}

export async function listAssignmentsForUser(profile: UserProfile): Promise<Assignment[]> {
  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    const data = await apiRequest<{ assignments: Assignment[] }>('/api/assignments');
    return data.assignments;
  }
  const store = loadDemoStore();
  if (profile.role === 'teacher') return store.assignments.filter((a) => a.teacherId === profile.uid);
  const ids = new Set(store.classes.filter((c) => c.studentIds.includes(profile.uid)).map((c) => c.id));
  return store.assignments.filter((a) => ids.has(a.classId));
}

export async function createAssignment(
  teacher: UserProfile,
  payload: Omit<Assignment, 'id' | 'teacherId' | 'teacherName' | 'createdAt'>
): Promise<Assignment> {
  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    const data = await apiRequest<{ assignment: Assignment }>('/api/assignments', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return data.assignment;
  }
  const exp = EXPERIMENTS_INDEX.find((e) => e.id === payload.experimentId);
  if (!exp || exp.subject !== payload.subject || exp.grade !== payload.grade) {
    throw new Error('Bài thí nghiệm không khớp với phân môn và khối lớp.');
  }
  const dueDate = new Date(payload.dueAt);
  if (Number.isNaN(dueDate.getTime())) throw new Error('Hạn nộp bài không hợp lệ.');
  const store = loadDemoStore();
  const asg: Assignment = {
    ...payload,
    id: `asg-${Date.now()}`,
    teacherId: teacher.uid,
    teacherName: teacher.displayName,
    dueAt: dueDate.toISOString(),
    createdAt: new Date().toISOString()
  };
  store.assignments.unshift(asg);
  saveDemoStore(store);
  return asg;
}

export async function deleteAssignmentCascade(teacher: UserProfile, assignmentId: string): Promise<void> {
  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    await apiRequest(`/api/assignments/${encodeURIComponent(assignmentId)}`, { method: 'DELETE' });
    return;
  }
  const store = loadDemoStore();
  store.assignments = store.assignments.filter((a) => !(a.id === assignmentId && a.teacherId === teacher.uid));
  store.submissions = store.submissions.filter((s) => s.assignmentId !== assignmentId);
  saveDemoStore(store);
}

export async function listSubmissionsForStudent(studentUid: string): Promise<Submission[]> {
  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    const data = await apiRequest<{ submissions: Submission[] }>('/api/submissions');
    return data.submissions;
  }
  return loadDemoStore().submissions.filter((s) => s.studentId === studentUid);
}

export async function listSubmissionsForAssignment(assignmentId: string): Promise<Submission[]> {
  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    const data = await apiRequest<{ submissions: Submission[] }>(
      `/api/submissions?assignmentId=${encodeURIComponent(assignmentId)}`
    );
    return data.submissions;
  }
  return loadDemoStore().submissions.filter((s) => s.assignmentId === assignmentId);
}

export async function saveStudentSubmission(
  assignment: Assignment,
  student: UserProfile,
  draft: {
    status: 'draft' | 'submitted';
    tableValues: Record<string, Record<string, string>>;
    calcAnswers: Record<string, { steps: string; result: string }>;
    report: Submission['report'];
    snapshotDataUrl?: string;
  }
): Promise<Submission> {
  if (draft.snapshotDataUrl && !draft.snapshotDataUrl.startsWith('/api/uploads/') && draft.snapshotDataUrl.length > MAX_SNAPSHOT_CHARS) {
    throw new Error('Ảnh chụp 3D vượt quá giới hạn 350 KB.');
  }

  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    const data = await apiRequest<{ submission: Submission }>(
      `/api/submissions/${encodeURIComponent(assignment.id)}`,
      {
        method: 'PUT',
        body: JSON.stringify({
          status: draft.status,
          tableValues: draft.tableValues,
          calcAnswers: draft.calcAnswers,
          report: draft.report,
          snapshotDataUrl: draft.snapshotDataUrl ?? ''
        })
      }
    );
    return data.submission;
  }

  const store = loadDemoStore();
  const id = `${assignment.id}_${student.uid}`;
  const existingIdx = store.submissions.findIndex((s) => s.id === id);
  if (existingIdx >= 0 && store.submissions[existingIdx].status === 'graded') {
    throw new Error('Bài làm đã được chấm điểm.');
  }
  const now = new Date().toISOString();
  const next: Submission = {
    id,
    assignmentId: assignment.id,
    classId: assignment.classId,
    studentId: student.uid,
    studentCode: student.userCode,
    studentUsername: student.username,
    studentName: student.displayName,
    studentSchool: student.school,
    studentClass: student.className,
    status: draft.status,
    tableValues: draft.tableValues,
    calcAnswers: draft.calcAnswers,
    report: draft.report,
    snapshotDataUrl: draft.snapshotDataUrl,
    submittedAt: draft.status === 'submitted' ? now : store.submissions[existingIdx]?.submittedAt,
    updatedAt: now
  };
  if (existingIdx >= 0) store.submissions[existingIdx] = next;
  else store.submissions.push(next);
  saveDemoStore(store);
  return next;
}

export async function gradeStudentSubmission(
  teacher: UserProfile,
  submissionId: string,
  score: number,
  feedback: string
): Promise<Submission> {
  if (Number.isNaN(score) || score < 0 || score > 10) {
    throw new Error('Điểm số hợp lệ phải nằm trong khoảng 0 đến 10.');
  }
  const mode = await detectBackendMode();
  if (mode === 'server-sqlite') {
    const data = await apiRequest<{ submission: Submission }>(
      `/api/submissions/${encodeURIComponent(submissionId)}/grade`,
      {
        method: 'POST',
        body: JSON.stringify({ score, feedback })
      }
    );
    return data.submission;
  }
  if (teacher.role !== 'teacher') throw new Error('Chỉ giáo viên mới được chấm điểm.');
  const store = loadDemoStore();
  const sub = store.submissions.find((s) => s.id === submissionId);
  if (!sub) throw new Error('Không tìm thấy bài nộp.');
  const now = new Date().toISOString();
  sub.score = Math.round(score * 100) / 100;
  sub.feedback = feedback.trim().slice(0, 1000);
  sub.status = 'graded';
  sub.gradedAt = now;
  sub.updatedAt = now;
  saveDemoStore(store);
  return sub;
}
