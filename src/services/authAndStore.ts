import type { Assignment, Classroom, GradeLevel, Submission, UserProfile } from '../types/science';
import { EXPERIMENTS_INDEX } from '../data/experimentsIndex';

const STORAGE_KEY = 'khoahoc3d_demo_store_v1';
const MAX_SNAPSHOT_CHARS = 350_000;

interface DemoStoreData {
  activeUid: string | null;
  users: UserProfile[];
  classes: Classroom[];
  assignments: Assignment[];
  submissions: Submission[];
}

export const isFirebaseConfigured = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY &&
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN &&
    import.meta.env.VITE_FIREBASE_PROJECT_ID &&
    import.meta.env.VITE_FIREBASE_APP_ID
);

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
    username: 'giaovien.khtn',
    email: 'giaovien@demo.khoahoc3d.local',
    displayName: 'Thầy Minh (GV Mẫu)',
    role: 'teacher',
    school: 'THCS Thực hành KHTN',
    className: 'Tổ Khoa học tự nhiên',
    createdAt: now
  };

  const student: UserProfile = {
    uid: 'demo-student-1',
    userCode: 'KH-HS0001',
    username: 'hocsinh.9a',
    email: 'hocsinh@demo.khoahoc3d.local',
    displayName: 'Nguyễn An (HS Mẫu)',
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
    calculations: [
      { id: 'c1', label: 'Tính công suất điện ở lần đo 3', formulaHint: 'P = U · I', unit: 'W' }
    ],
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
    // ignore corrupted storage
  }
  const initial = createInitialDemoData();
  saveDemoStore(initial);
  return initial;
}

function saveDemoStore(data: DemoStoreData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    throw new Error('Bộ nhớ trình duyệt đã đầy — hãy xóa bớt ảnh chụp cũ.');
  }
}

export function getActiveProfile(): UserProfile | null {
  const store = loadDemoStore();
  if (!store.activeUid) return null;
  return store.users.find((u) => u.uid === store.activeUid) ?? null;
}

export function switchDemoRole(role: 'student' | 'teacher'): UserProfile {
  const store = loadDemoStore();
  const target = store.users.find((u) => u.role === role) ?? store.users[0];
  store.activeUid = target.uid;
  saveDemoStore(store);
  return target;
}

export function logoutProfile(): void {
  const store = loadDemoStore();
  store.activeUid = null;
  saveDemoStore(store);
}

export function registerDemoStudent(input: {
  displayName: string;
  username: string;
  school: string;
  className: string;
  email: string;
}): UserProfile {
  const store = loadDemoStore();
  const cleanName = input.displayName.trim();
  if (!cleanName) throw new Error('Vui lòng nhập họ và tên.');
  const cleanUser = input.username
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 24);
  if (cleanUser.length < 3) throw new Error('Tên đăng nhập cần tối thiểu 3 ký tự (chữ thường, số, ., _, -).');
  if (store.users.some((u) => u.username === cleanUser)) {
    throw new Error('Tên đăng nhập đã tồn tại.');
  }

  // Always create student role on client signup (prevents self-promotion to teacher!)
  const profile: UserProfile = {
    uid: `demo-${Date.now()}`,
    userCode: `KH-${randomCode(6)}`,
    username: cleanUser,
    email: input.email.trim() || `${cleanUser}@demo.local`,
    displayName: cleanName,
    role: 'student',
    school: input.school.trim() || 'THCS Thực hành',
    className: input.className.trim() || '8A',
    createdAt: new Date().toISOString()
  };

  store.users.push(profile);
  store.activeUid = profile.uid;
  saveDemoStore(store);
  return profile;
}

export function listClassesForUser(profile: UserProfile): Classroom[] {
  const store = loadDemoStore();
  if (profile.role === 'teacher') {
    return store.classes.filter((c) => c.teacherId === profile.uid);
  }
  return store.classes.filter((c) => c.studentIds.includes(profile.uid));
}

export function createClassroom(teacher: UserProfile, name: string, grade: GradeLevel): Classroom {
  if (teacher.role !== 'teacher') throw new Error('Chỉ tài khoản giáo viên mới được tạo lớp.');
  const clean = name.trim();
  if (!clean) throw new Error('Vui lòng nhập tên lớp.');
  const store = loadDemoStore();
  const cls: Classroom = {
    id: `cls-${Date.now()}`,
    name: clean,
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

/** Deletes a classroom AND cascades cleanup to its assignments and submissions (prevents orphaned data). */
export function deleteClassroomCascade(teacher: UserProfile, classId: string): void {
  if (teacher.role !== 'teacher') throw new Error('Không có quyền xóa lớp.');
  const store = loadDemoStore();
  const target = store.classes.find((c) => c.id === classId && c.teacherId === teacher.uid);
  if (!target) return;
  const affectedAsgIds = new Set(store.assignments.filter((a) => a.classId === classId).map((a) => a.id));
  store.classes = store.classes.filter((c) => c.id !== classId);
  store.assignments = store.assignments.filter((a) => a.classId !== classId);
  store.submissions = store.submissions.filter((s) => !affectedAsgIds.has(s.assignmentId));
  saveDemoStore(store);
}

export function joinClassroomByCode(student: UserProfile, joinCode: string): Classroom {
  const code = joinCode.trim().toUpperCase();
  if (!code) throw new Error('Vui lòng nhập mã lớp.');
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

export function listAssignmentsForUser(profile: UserProfile): Assignment[] {
  const store = loadDemoStore();
  if (profile.role === 'teacher') {
    return store.assignments.filter((a) => a.teacherId === profile.uid);
  }
  const myClassIds = new Set(store.classes.filter((c) => c.studentIds.includes(profile.uid)).map((c) => c.id));
  return store.assignments.filter((a) => myClassIds.has(a.classId));
}

export function createAssignment(
  teacher: UserProfile,
  payload: Omit<Assignment, 'id' | 'teacherId' | 'teacherName' | 'createdAt'>
): Assignment {
  if (teacher.role !== 'teacher') throw new Error('Chỉ giáo viên mới được giao bài.');
  const exp = EXPERIMENTS_INDEX.find((e) => e.id === payload.experimentId);
  if (!exp) throw new Error('Bài thí nghiệm 3D không hợp lệ.');
  if (exp.subject !== payload.subject || exp.grade !== payload.grade) {
    throw new Error('Bài thí nghiệm không khớp với phân môn và khối lớp đã chọn.');
  }
  const dueDate = new Date(payload.dueAt);
  if (Number.isNaN(dueDate.getTime())) throw new Error('Hạn nộp bài không hợp lệ.');
  if (!payload.classId) throw new Error('Vui lòng chọn lớp nhận bài.');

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

/** Deletes an assignment AND cascades cleanup to its submissions. */
export function deleteAssignmentCascade(teacher: UserProfile, assignmentId: string): void {
  if (teacher.role !== 'teacher') throw new Error('Không có quyền xóa bài tập.');
  const store = loadDemoStore();
  store.assignments = store.assignments.filter((a) => !(a.id === assignmentId && a.teacherId === teacher.uid));
  store.submissions = store.submissions.filter((s) => s.assignmentId !== assignmentId);
  saveDemoStore(store);
}

export function listSubmissionsForStudent(studentUid: string): Submission[] {
  const store = loadDemoStore();
  return store.submissions.filter((s) => s.studentId === studentUid);
}

export function listSubmissionsForAssignment(assignmentId: string): Submission[] {
  const store = loadDemoStore();
  return store.submissions.filter((s) => s.assignmentId === assignmentId);
}

export function saveStudentSubmission(
  assignment: Assignment,
  student: UserProfile,
  draft: {
    status: 'draft' | 'submitted';
    tableValues: Record<string, Record<string, string>>;
    calcAnswers: Record<string, { steps: string; result: string }>;
    report: Submission['report'];
    snapshotDataUrl?: string;
  }
): Submission {
  // Never silently drop the 3D snapshot! Reject explicitly if over safety limit.
  if (draft.snapshotDataUrl && draft.snapshotDataUrl.length > MAX_SNAPSHOT_CHARS) {
    throw new Error('Ảnh chụp 3D vượt quá giới hạn 350 KB. Hãy chụp lại với khung hình nhỏ hơn.');
  }

  const store = loadDemoStore();
  const id = `${assignment.id}_${student.uid}`;
  const existingIdx = store.submissions.findIndex((s) => s.id === id);
  const existing = existingIdx >= 0 ? store.submissions[existingIdx] : null;
  if (existing?.status === 'graded') {
    throw new Error('Bài làm đã được giáo viên chấm điểm nên không thể chỉnh sửa.');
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
    submittedAt: draft.status === 'submitted' ? now : existing?.submittedAt,
    updatedAt: now
  };

  if (existingIdx >= 0) store.submissions[existingIdx] = next;
  else store.submissions.push(next);
  saveDemoStore(store);
  return next;
}

export function gradeStudentSubmission(
  teacher: UserProfile,
  submissionId: string,
  score: number,
  feedback: string
): Submission {
  if (teacher.role !== 'teacher') throw new Error('Chỉ giáo viên mới được chấm điểm.');
  if (Number.isNaN(score) || score < 0 || score > 10) {
    throw new Error('Điểm số hợp lệ phải nằm trong khoảng từ 0 đến 10.');
  }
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
