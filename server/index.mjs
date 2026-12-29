import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { CONFIG } from './env.mjs';
import {
  DB_PATH,
  UPLOADS_DIR,
  createSession,
  db,
  getUserBySessionToken,
  hashPassword,
  mapUserRow,
  randomCode,
  revokeSession,
  safeDeleteUploadFile,
  timingSafeEqualsStr,
  verifyPassword
} from './db.mjs';
import { TRUSTED_LESSONS, handleAiChat } from './aiHandler.mjs';

const COOKIE_NAME = 'kh3d_session';
const MAX_JSON_BYTES = 560 * 1024; // 560 KB cap prevents memory DoS
const MAX_SNAPSHOT_BYTES = 320 * 1024; // 320 KB cap for decoded JPEG snapshot

// Login brute-force protection: 15 attempts / 15 min per IP
const loginRateBucket = new Map();
function checkLoginRate(ip) {
  const now = Date.now();
  const windowMs = 15 * 60_000;
  const arr = (loginRateBucket.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= 15) {
    loginRateBucket.set(ip, arr);
    return false;
  }
  arr.push(now);
  loginRateBucket.set(ip, arr);
  return true;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.mp4': 'video/mp4'
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'self';"
};

function getClientIp(req) {
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) return cfIp.trim();
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim();
  return req.socket.remoteAddress || '127.0.0.1';
}

function isSecureRequest(req) {
  const proto = req.headers['x-forwarded-proto'];
  return proto === 'https' || Boolean(req.headers['cf-visitor']?.includes('"https"'));
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie;
  if (!raw) return out;
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

function buildSessionCookie(req, token, maxAgeSec) {
  const parts = [`${COOKIE_NAME}=${encodeURIComponent(token)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (typeof maxAgeSec === 'number') parts.push(`Max-Age=${maxAgeSec}`);
  if (isSecureRequest(req)) parts.push('Secure');
  return parts.join('; ');
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_JSON_BYTES) {
        reject(Object.assign(new Error('Dữ liệu gửi lên vượt quá giới hạn cho phép.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('JSON không hợp lệ.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function hydrateClassroom(row) {
  const teacher = db.prepare('SELECT display_name FROM users WHERE uid = ?').get(row.teacher_id);
  const members = db
    .prepare(
      `SELECT u.uid, u.user_code, u.username, u.display_name, u.school, u.class_name
       FROM class_members m
       JOIN users u ON u.uid = m.student_id
       WHERE m.class_id = ?
       ORDER BY u.display_name ASC`
    )
    .all(row.id);

  return {
    id: row.id,
    name: row.name,
    grade: row.grade,
    joinCode: row.join_code,
    teacherId: row.teacher_id,
    teacherName: teacher?.display_name ?? 'Giáo viên',
    studentIds: members.map((m) => m.uid),
    students: members.map((m) => ({
      uid: m.uid,
      userCode: m.user_code,
      username: m.username,
      displayName: m.display_name,
      school: m.school,
      className: m.class_name
    })),
    createdAt: row.created_at
  };
}

function hydrateAssignment(row) {
  const teacher = db.prepare('SELECT display_name FROM users WHERE uid = ?').get(row.teacher_id);
  const cls = db.prepare('SELECT name FROM classes WHERE id = ?').get(row.class_id);
  return {
    id: row.id,
    title: row.title,
    teacherId: row.teacher_id,
    teacherName: teacher?.display_name ?? 'Giáo viên',
    classId: row.class_id,
    className: cls?.name ?? '',
    experimentId: row.experiment_id,
    subject: row.subject,
    grade: row.grade,
    lessonCode: row.lesson_code,
    dueAt: row.due_at,
    table: JSON.parse(row.table_json),
    calculations: JSON.parse(row.calculations_json),
    reportSections: JSON.parse(row.report_sections_json),
    createdAt: row.created_at
  };
}

function hydrateSubmission(row) {
  const stu = db
    .prepare('SELECT user_code, username, display_name, school, class_name FROM users WHERE uid = ?')
    .get(row.student_id);
  return {
    id: row.id,
    assignmentId: row.assignment_id,
    classId: row.class_id,
    studentId: row.student_id,
    studentCode: stu?.user_code ?? '',
    studentUsername: stu?.username ?? '',
    studentName: stu?.display_name ?? 'Học sinh',
    studentSchool: stu?.school ?? '',
    studentClass: stu?.class_name ?? '',
    status: row.status,
    tableValues: JSON.parse(row.table_values_json),
    calcAnswers: JSON.parse(row.calc_answers_json),
    report: JSON.parse(row.report_json),
    snapshotDataUrl: row.snapshot_file ? `/api/uploads/${row.snapshot_file}` : undefined,
    score: typeof row.score === 'number' ? row.score : undefined,
    feedback: row.feedback ?? undefined,
    submittedAt: row.submitted_at ?? undefined,
    gradedAt: row.graded_at ?? undefined,
    updatedAt: row.updated_at
  };
}

function saveSnapshotFromDataUrl(dataUrl, oldFile) {
  if (!dataUrl) return oldFile ?? null;
  // Already stored upload URL — keep existing file
  if (typeof dataUrl === 'string' && dataUrl.startsWith('/api/uploads/')) {
    return oldFile ?? null;
  }
  const match = String(dataUrl).match(/^data:image\/(jpeg|jpg|png);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    throw Object.assign(new Error('Định dạng ảnh chụp 3D không hợp lệ (chỉ hỗ trợ JPEG/PNG).'), { status: 400 });
  }
  const ext = match[1] === 'png' ? 'png' : 'jpg';
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length > MAX_SNAPSHOT_BYTES) {
    throw Object.assign(new Error('Ảnh chụp 3D vượt quá giới hạn 320 KB.'), { status: 413 });
  }
  const filename = `snap_${crypto.randomBytes(12).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buf);
  if (oldFile && oldFile !== filename) safeDeleteUploadFile(oldFile);
  return filename;
}

export function listLanIpv4() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const list of Object.values(nets)) {
    for (const info of list ?? []) {
      if (info.family === 'IPv4' && !info.internal) ips.push(info.address);
    }
  }
  return ips;
}

async function handleApi(req, res, url, runtimeInfo) {
  const method = req.method || 'GET';
  const pathname = url.pathname;
  const cookies = parseCookies(req);
  const currentUser = getUserBySessionToken(cookies[COOKIE_NAME]);
  const clientIp = getClientIp(req);

  // Health & Server Info
  if (method === 'GET' && pathname === '/api/health') {
    const activePort = runtimeInfo?.port ?? CONFIG.port;
    const lanEnabled = runtimeInfo ? runtimeInfo.host !== '127.0.0.1' && runtimeInfo.host !== 'localhost' : true;
    return sendJson(res, 200, {
      ok: true,
      app: 'khoahoc3d-thcs',
      mode: 'self-hosted-sqlite',
      desktop: Boolean(runtimeInfo?.desktop),
      lanEnabled,
      port: activePort,
      aiConfigured: Boolean(CONFIG.openRouterKey),
      lanUrls: lanEnabled ? listLanIpv4().map((ip) => `http://${ip}:${activePort}`) : [],
      time: new Date().toISOString()
    });
  }

  // AI Tutor endpoint
  if (method === 'POST' && pathname === '/api/ai-chat') {
    const body = await readJsonBody(req);
    const result = await handleAiChat(body, clientIp);
    return sendJson(res, result.status, result.data);
  }

  // Auth: current session
  if (method === 'GET' && pathname === '/api/auth/me') {
    return sendJson(res, 200, { user: currentUser });
  }

  // Auth: logout
  if (method === 'POST' && pathname === '/api/auth/logout') {
    revokeSession(cookies[COOKIE_NAME]);
    return sendJson(
      res,
      200,
      { ok: true },
      { 'Set-Cookie': buildSessionCookie(req, '', 0) }
    );
  }

  // Auth: login
  if (method === 'POST' && pathname === '/api/auth/login') {
    if (!checkLoginRate(clientIp)) {
      return sendJson(res, 429, { error: 'Bạn nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.' });
    }
    const body = await readJsonBody(req);
    const identifier = String(body.identifier || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!identifier || !password) {
      return sendJson(res, 400, { error: 'Vui lòng nhập tên đăng nhập (hoặc email) và mật khẩu.' });
    }

    const row = db
      .prepare('SELECT * FROM users WHERE lower(username) = ? OR lower(email) = ?')
      .get(identifier, identifier);
    if (!row || !verifyPassword(password, row.password_hash)) {
      return sendJson(res, 401, { error: 'Tên đăng nhập hoặc mật khẩu chưa đúng.' });
    }

    const { rawToken } = createSession(row.uid);
    return sendJson(
      res,
      200,
      { user: mapUserRow(row) },
      { 'Set-Cookie': buildSessionCookie(req, rawToken, CONFIG.sessionDays * 86400) }
    );
  }

  // Auth: register (teacher role STRICTLY requires server-verified TEACHER_INVITE_CODE!)
  if (method === 'POST' && pathname === '/api/auth/register') {
    if (!checkLoginRate(clientIp)) {
      return sendJson(res, 429, { error: 'Quá nhiều yêu cầu đăng ký. Thử lại sau.' });
    }
    const body = await readJsonBody(req);
    const displayName = String(body.displayName || '').trim().slice(0, 80);
    const username = String(body.username || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '')
      .slice(0, 24);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 120) || `${username}@khoahoc3d.local`;
    const password = String(body.password || '');
    const school = String(body.school || '').trim().slice(0, 100);
    const className = String(body.className || '').trim().slice(0, 40);
    const requestedRole = body.role === 'teacher' ? 'teacher' : 'student';
    const inviteCode = String(body.teacherInviteCode || '').trim();

    if (!displayName) return sendJson(res, 400, { error: 'Vui lòng nhập họ và tên.' });
    if (username.length < 3) return sendJson(res, 400, { error: 'Tên đăng nhập tối thiểu 3 ký tự (a-z, 0-9, ., _, -).' });
    if (password.length < 6) return sendJson(res, 400, { error: 'Mật khẩu tối thiểu 6 ký tự.' });

    if (requestedRole === 'teacher') {
      if (!inviteCode || !timingSafeEqualsStr(inviteCode, CONFIG.teacherInviteCode)) {
        return sendJson(res, 403, { error: 'Mã mời giáo viên chưa đúng. Liên hệ quản trị viên máy chủ.' });
      }
    }

    const exists = db
      .prepare('SELECT uid FROM users WHERE lower(username) = ? OR lower(email) = ?')
      .get(username, email);
    if (exists) {
      return sendJson(res, 409, { error: 'Tên đăng nhập hoặc email đã được đăng ký.' });
    }

    const uid = `usr-${crypto.randomUUID()}`;
    const userCode = `KH-${randomCode(6)}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO users (uid, user_code, username, email, display_name, role, school, class_name, password_hash, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(uid, userCode, username, email, displayName, requestedRole, school, className, hashPassword(password), now, now);

    const user = mapUserRow(db.prepare('SELECT * FROM users WHERE uid = ?').get(uid));
    const { rawToken } = createSession(uid);
    return sendJson(
      res,
      201,
      { user },
      { 'Set-Cookie': buildSessionCookie(req, rawToken, CONFIG.sessionDays * 86400) }
    );
  }

  // Protected routes require login
  if (!currentUser) {
    return sendJson(res, 401, { error: 'Vui lòng đăng nhập để sử dụng tính năng này.' });
  }

  // Authenticated upload serving (only owning student or owning assignment teacher!)
  if (method === 'GET' && pathname.startsWith('/api/uploads/')) {
    const filename = pathname.slice('/api/uploads/'.length);
    if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png)$/.test(filename)) {
      return sendJson(res, 400, { error: 'Tên tệp không hợp lệ.' });
    }
    const subRow = db
      .prepare(
        `SELECT s.student_id, a.teacher_id
         FROM submissions s
         JOIN assignments a ON a.id = s.assignment_id
         WHERE s.snapshot_file = ?`
      )
      .get(filename);
    if (!subRow) return sendJson(res, 404, { error: 'Không tìm thấy ảnh.' });
    if (subRow.student_id !== currentUser.uid && subRow.teacher_id !== currentUser.uid) {
      return sendJson(res, 403, { error: 'Bạn không có quyền xem ảnh này.' });
    }
    const fullPath = path.join(UPLOADS_DIR, filename);
    if (!fs.existsSync(fullPath)) return sendJson(res, 404, { error: 'Tệp ảnh không tồn tại trên đĩa.' });
    const ext = path.extname(filename).toLowerCase();
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': MIME_TYPES[ext] || 'image/jpeg',
      'Cache-Control': 'private, max-age=3600'
    });
    fs.createReadStream(fullPath).pipe(res);
    return;
  }

  // Classes: list
  if (method === 'GET' && pathname === '/api/classes') {
    const rows =
      currentUser.role === 'teacher'
        ? db.prepare('SELECT * FROM classes WHERE teacher_id = ? ORDER BY created_at DESC').all(currentUser.uid)
        : db
            .prepare(
              `SELECT c.* FROM classes c
               JOIN class_members m ON m.class_id = c.id
               WHERE m.student_id = ?
               ORDER BY c.created_at DESC`
            )
            .all(currentUser.uid);
    return sendJson(res, 200, { classes: rows.map(hydrateClassroom) });
  }

  // Classes: create (teacher only)
  if (method === 'POST' && pathname === '/api/classes') {
    if (currentUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới được tạo lớp.' });
    const body = await readJsonBody(req);
    const name = String(body.name || '').trim().slice(0, 40);
    const grade = Number(body.grade);
    if (!name || !Number.isInteger(grade) || grade < 6 || grade > 9) {
      return sendJson(res, 400, { error: 'Tên lớp hoặc khối lớp (6–9) chưa hợp lệ.' });
    }
    const id = `cls-${crypto.randomUUID().slice(0, 12)}`;
    const joinCode = randomCode(6);
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO classes (id, name, grade, join_code, teacher_id, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, name, grade, joinCode, currentUser.uid, now);
    const row = db.prepare('SELECT * FROM classes WHERE id = ?').get(id);
    return sendJson(res, 201, { classroom: hydrateClassroom(row) });
  }

  // Classes: student join by joinCode
  if (method === 'POST' && pathname === '/api/classes/join') {
    if (currentUser.role !== 'student') return sendJson(res, 403, { error: 'Chỉ học sinh mới tham gia lớp bằng mã.' });
    const body = await readJsonBody(req);
    const code = String(body.joinCode || '').trim().toUpperCase();
    if (!code) return sendJson(res, 400, { error: 'Vui lòng nhập mã lớp.' });
    const cls = db.prepare('SELECT * FROM classes WHERE join_code = ?').get(code);
    if (!cls) return sendJson(res, 404, { error: `Không tìm thấy lớp học có mã "${code}".` });
    db.prepare('INSERT OR IGNORE INTO class_members (class_id, student_id, joined_at) VALUES (?, ?, ?)').run(
      cls.id,
      currentUser.uid,
      new Date().toISOString()
    );
    return sendJson(res, 200, { classroom: hydrateClassroom(cls) });
  }

  // Classes: delete (owning teacher only + cascade delete upload files)
  if (method === 'DELETE' && pathname.startsWith('/api/classes/')) {
    if (currentUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới được xóa lớp.' });
    const classId = pathname.slice('/api/classes/'.length);
    const cls = db.prepare('SELECT * FROM classes WHERE id = ? AND teacher_id = ?').get(classId, currentUser.uid);
    if (!cls) return sendJson(res, 404, { error: 'Không tìm thấy lớp học.' });

    const files = db
      .prepare(
        `SELECT s.snapshot_file FROM submissions s
         JOIN assignments a ON a.id = s.assignment_id
         WHERE a.class_id = ? AND s.snapshot_file IS NOT NULL`
      )
      .all(classId);
    db.prepare('DELETE FROM classes WHERE id = ?').run(classId);
    files.forEach((f) => safeDeleteUploadFile(f.snapshot_file));
    return sendJson(res, 200, { ok: true });
  }

  // Assignments: list
  if (method === 'GET' && pathname === '/api/assignments') {
    const rows =
      currentUser.role === 'teacher'
        ? db.prepare('SELECT * FROM assignments WHERE teacher_id = ? ORDER BY created_at DESC').all(currentUser.uid)
        : db
            .prepare(
              `SELECT a.* FROM assignments a
               JOIN class_members m ON m.class_id = a.class_id
               WHERE m.student_id = ?
               ORDER BY a.created_at DESC`
            )
            .all(currentUser.uid);
    return sendJson(res, 200, { assignments: rows.map(hydrateAssignment) });
  }

  // Assignments: create (teacher only)
  if (method === 'POST' && pathname === '/api/assignments') {
    if (currentUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới được giao bài.' });
    const body = await readJsonBody(req);
    const experimentId = String(body.experimentId || '');
    const lesson = TRUSTED_LESSONS[experimentId];
    if (!lesson) return sendJson(res, 400, { error: 'Bài thí nghiệm 3D không tồn tại.' });
    if (lesson.subject !== body.subject || lesson.grade !== Number(body.grade)) {
      return sendJson(res, 400, { error: 'Bài thí nghiệm không khớp phân môn và khối lớp.' });
    }
    const cls = db
      .prepare('SELECT id FROM classes WHERE id = ? AND teacher_id = ?')
      .get(String(body.classId || ''), currentUser.uid);
    if (!cls) return sendJson(res, 403, { error: 'Lớp nhận bài không hợp lệ.' });

    const dueDate = new Date(String(body.dueAt || ''));
    if (Number.isNaN(dueDate.getTime())) return sendJson(res, 400, { error: 'Hạn nộp bài không hợp lệ.' });

    const id = `asg-${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    const title = String(body.title || lesson.title).trim().slice(0, 160);
    const lessonCode = String(body.lessonCode || '').trim().slice(0, 40);

    db.prepare(
      `INSERT INTO assignments (id, title, teacher_id, class_id, experiment_id, subject, grade, lesson_code, due_at, table_json, calculations_json, report_sections_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      title,
      currentUser.uid,
      cls.id,
      experimentId,
      lesson.subject,
      lesson.grade,
      lessonCode,
      dueDate.toISOString(),
      JSON.stringify(body.table ?? { columns: [], rows: [] }),
      JSON.stringify(Array.isArray(body.calculations) ? body.calculations : []),
      JSON.stringify(Array.isArray(body.reportSections) ? body.reportSections : ['conclusion']),
      now
    );

    const row = db.prepare('SELECT * FROM assignments WHERE id = ?').get(id);
    return sendJson(res, 201, { assignment: hydrateAssignment(row) });
  }

  // Assignments: delete (owning teacher only + cascade delete upload files)
  if (method === 'DELETE' && pathname.startsWith('/api/assignments/')) {
    if (currentUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới được xóa bài tập.' });
    const assignmentId = pathname.slice('/api/assignments/'.length);
    const asg = db
      .prepare('SELECT id FROM assignments WHERE id = ? AND teacher_id = ?')
      .get(assignmentId, currentUser.uid);
    if (!asg) return sendJson(res, 404, { error: 'Không tìm thấy bài tập.' });

    const files = db
      .prepare('SELECT snapshot_file FROM submissions WHERE assignment_id = ? AND snapshot_file IS NOT NULL')
      .all(assignmentId);
    db.prepare('DELETE FROM assignments WHERE id = ?').run(assignmentId);
    files.forEach((f) => safeDeleteUploadFile(f.snapshot_file));
    return sendJson(res, 200, { ok: true });
  }

  // Submissions: list
  if (method === 'GET' && pathname === '/api/submissions') {
    const assignmentId = url.searchParams.get('assignmentId');
    if (currentUser.role === 'teacher') {
      if (!assignmentId) return sendJson(res, 400, { error: 'Thiếu assignmentId.' });
      const owns = db
        .prepare('SELECT id FROM assignments WHERE id = ? AND teacher_id = ?')
        .get(assignmentId, currentUser.uid);
      if (!owns) return sendJson(res, 403, { error: 'Bạn không có quyền xem bài nộp này.' });
      const rows = db
        .prepare('SELECT * FROM submissions WHERE assignment_id = ? ORDER BY updated_at DESC')
        .all(assignmentId);
      return sendJson(res, 200, { submissions: rows.map(hydrateSubmission) });
    }
    const rows = db
      .prepare('SELECT * FROM submissions WHERE student_id = ? ORDER BY updated_at DESC')
      .all(currentUser.uid);
    return sendJson(res, 200, { submissions: rows.map(hydrateSubmission) });
  }

  // Submissions: student save draft / submit
  if (method === 'PUT' && pathname.startsWith('/api/submissions/')) {
    if (currentUser.role !== 'student') return sendJson(res, 403, { error: 'Chỉ học sinh mới nộp bài làm.' });
    const assignmentId = pathname.slice('/api/submissions/'.length);
    const asg = db
      .prepare(
        `SELECT a.* FROM assignments a
         JOIN class_members m ON m.class_id = a.class_id
         WHERE a.id = ? AND m.student_id = ?`
      )
      .get(assignmentId, currentUser.uid);
    if (!asg) return sendJson(res, 403, { error: 'Bạn không thuộc lớp được giao bài tập này.' });

    const body = await readJsonBody(req);
    const status = body.status === 'submitted' ? 'submitted' : 'draft';
    const id = `${assignmentId}_${currentUser.uid}`;
    const existing = db.prepare('SELECT * FROM submissions WHERE id = ?').get(id);
    if (existing?.status === 'graded') {
      return sendJson(res, 409, { error: 'Bài làm đã được giáo viên chấm điểm nên không thể chỉnh sửa.' });
    }

    let snapshotFile = existing?.snapshot_file ?? null;
    if (body.snapshotDataUrl === null || body.snapshotDataUrl === '') {
      if (snapshotFile) safeDeleteUploadFile(snapshotFile);
      snapshotFile = null;
    } else if (typeof body.snapshotDataUrl === 'string') {
      snapshotFile = saveSnapshotFromDataUrl(body.snapshotDataUrl, snapshotFile);
    }

    const now = new Date().toISOString();
    const submittedAt = status === 'submitted' ? now : existing?.submitted_at ?? null;

    db.prepare(
      `INSERT INTO submissions (id, assignment_id, class_id, student_id, status, table_values_json, calc_answers_json, report_json, snapshot_file, submitted_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         status = excluded.status,
         table_values_json = excluded.table_values_json,
         calc_answers_json = excluded.calc_answers_json,
         report_json = excluded.report_json,
         snapshot_file = excluded.snapshot_file,
         submitted_at = COALESCE(excluded.submitted_at, submissions.submitted_at),
         updated_at = excluded.updated_at`
    ).run(
      id,
      assignmentId,
      asg.class_id,
      currentUser.uid,
      status,
      JSON.stringify(body.tableValues ?? {}),
      JSON.stringify(body.calcAnswers ?? {}),
      JSON.stringify(body.report ?? {}),
      snapshotFile,
      submittedAt,
      now
    );

    const saved = db.prepare('SELECT * FROM submissions WHERE id = ?').get(id);
    return sendJson(res, 200, { submission: hydrateSubmission(saved) });
  }

  // Submissions: teacher grade
  if (method === 'POST' && pathname.startsWith('/api/submissions/') && pathname.endsWith('/grade')) {
    if (currentUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới được chấm điểm.' });
    const subId = pathname.slice('/api/submissions/'.length, -'/grade'.length);
    const sub = db
      .prepare(
        `SELECT s.* FROM submissions s
         JOIN assignments a ON a.id = s.assignment_id
         WHERE s.id = ? AND a.teacher_id = ?`
      )
      .get(subId, currentUser.uid);
    if (!sub) return sendJson(res, 404, { error: 'Không tìm thấy bài nộp thuộc quyền quản lý của bạn.' });

    const body = await readJsonBody(req);
    const score = Number(body.score);
    if (Number.isNaN(score) || score < 0 || score > 10) {
      return sendJson(res, 400, { error: 'Điểm số phải từ 0 đến 10.' });
    }
    const feedback = String(body.feedback || '').trim().slice(0, 1000);
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE submissions
       SET score = ?, feedback = ?, status = 'graded', graded_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(Math.round(score * 100) / 100, feedback, now, now, subId);

    const updated = db.prepare('SELECT * FROM submissions WHERE id = ?').get(subId);
    return sendJson(res, 200, { submission: hydrateSubmission(updated) });
  }

  return sendJson(res, 404, { error: 'API endpoint not found' });
}

function serveStatic(req, res, url) {
  if (!fs.existsSync(CONFIG.distDir)) {
    res.writeHead(503, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Chưa build frontend. Hãy chạy "npm run build" trước.');
    return;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400, SECURITY_HEADERS);
    res.end('Bad Request');
    return;
  }
  const relPath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
  const distRoot = path.resolve(CONFIG.distDir);
  let target = path.resolve(distRoot, relPath);

  // Block path traversal outside distDir (including prefix-sibling bypasses)
  if (target !== distRoot && !target.startsWith(distRoot + path.sep)) {
    res.writeHead(403, SECURITY_HEADERS);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    // SPA fallback for client routes (/lab/..., /quiz, /island, /assignments, ...)
    target = path.join(CONFIG.distDir, 'index.html');
  }

  const ext = path.extname(target).toLowerCase();
  const cacheControl = relPath.startsWith('assets/')
    ? 'public, max-age=31536000, immutable'
    : relPath.startsWith('data/')
      ? 'public, max-age=300, stale-while-revalidate=86400'
      : 'no-cache';

  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': cacheControl
  });
  fs.createReadStream(target).pipe(res);
}

function serveUpdates(req, res, url) {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, SECURITY_HEADERS);
    res.end('Method Not Allowed');
    return;
  }

  const sub = url.pathname.slice('/updates/'.length);
  let targetPath = '';
  let contentType = 'application/octet-stream';
  let cacheControl = 'no-store';

  if (sub === 'delta-manifest.json') {
    targetPath = path.join(CONFIG.updatesDir, 'delta-manifest.json');
    contentType = 'application/json; charset=utf-8';
  } else if (sub.startsWith('blobs/')) {
    const blobName = sub.slice('blobs/'.length);
    if (!/^[a-f0-9]{64}\.gz$/.test(blobName)) {
      res.writeHead(400, SECURITY_HEADERS);
      res.end('Invalid blob name');
      return;
    }
    targetPath = path.join(CONFIG.updatesDir, 'blobs', blobName);
    contentType = 'application/gzip';
    cacheControl = 'public, max-age=31536000, immutable';
  } else if (/^[a-zA-Z0-9._-]+\.(yml|exe|blockmap)$/.test(sub)) {
    targetPath = path.join(CONFIG.updatesDir, sub);
    contentType = sub.endsWith('.yml') ? 'text/yaml; charset=utf-8' : 'application/octet-stream';
    cacheControl = sub.endsWith('.yml') ? 'no-store' : 'public, max-age=86400';
  } else {
    res.writeHead(404, SECURITY_HEADERS);
    res.end('Not Found');
    return;
  }

  if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
    res.writeHead(404, SECURITY_HEADERS);
    res.end('Update asset not found');
    return;
  }

  const stat = fs.statSync(targetPath);
  const total = stat.size;
  const rangeHeader = req.headers.range;

  // Support HTTP Byte-Range requests for differential .blockmap updates over LAN
  if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader)) {
    const [startStr, endStr] = rangeHeader.replace('bytes=', '').split('-');
    const start = startStr ? Number(startStr) : Math.max(0, total - Number(endStr));
    const end = endStr ? Math.min(total - 1, Number(endStr)) : total - 1;
    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
      res.writeHead(416, { ...SECURITY_HEADERS, 'Content-Range': `bytes */${total}` });
      res.end();
      return;
    }
    res.writeHead(206, {
      ...SECURITY_HEADERS,
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
      'Accept-Ranges': 'bytes',
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Content-Length': String(end - start + 1)
    });
    if (method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(targetPath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
    'Accept-Ranges': 'bytes',
    'Content-Length': String(total)
  });
  if (method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(targetPath).pipe(res);
}

export function createHttpServer(runtimeInfo) {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      if (url.pathname.startsWith('/api/')) {
        await handleApi(req, res, url, runtimeInfo);
        return;
      }
      if (url.pathname.startsWith('/updates/')) {
        serveUpdates(req, res, url);
        return;
      }
      serveStatic(req, res, url);
    } catch (err) {
      const status = typeof err?.status === 'number' ? err.status : 500;
      const message = err instanceof Error ? err.message : 'Lỗi máy chủ nội bộ.';
      if (!res.headersSent) {
        sendJson(res, status, { error: message });
      }
    }
  });
}

function isPortOccupiedOnLoopback(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port });
    socket.setTimeout(350);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

function listenOnce(server, port, host) {
  return new Promise((resolve, reject) => {
    const onError = (err) => {
      server.removeListener('listening', onListening);
      reject(err);
    };
    const onListening = () => {
      server.removeListener('error', onError);
      const addr = server.address();
      resolve(typeof addr === 'object' && addr ? addr.port : port);
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, host);
  });
}

/**
 * Starts the KhoaHoc3D HTTP + SQLite server.
 * Used by both CLI (`node server/index.mjs`) and the Electron Desktop main process.
 */
export async function startAppServer(options = {}) {
  const host = options.host ?? CONFIG.host;
  const preferredPort = Number(options.port ?? CONFIG.port);
  const autoPort = Boolean(options.autoPort);
  const desktop = Boolean(options.desktop);
  const quiet = Boolean(options.quiet);

  let chosenPort = preferredPort;
  if (autoPort) {
    let found = null;
    for (let p = preferredPort; p < preferredPort + 20; p++) {
      if (!(await isPortOccupiedOnLoopback(p))) {
        found = p;
        break;
      }
    }
    chosenPort = found ?? 0;
  } else if (await isPortOccupiedOnLoopback(preferredPort)) {
    throw Object.assign(
      new Error(
        `Cong ${preferredPort} dang duoc ung dung khac su dung tren 127.0.0.1. Hay doi PORT (vi du PORT=3801) trong file .env hoac dung tien trinh dang chiem cong nay.`
      ),
      { code: 'EADDRINUSE' }
    );
  }

  const runtimeInfo = { host, port: chosenPort, desktop };
  const server = createHttpServer(runtimeInfo);
  const actualPort = await listenOnce(server, chosenPort, host);
  runtimeInfo.port = actualPort;

  const lanEnabled = host !== '127.0.0.1' && host !== 'localhost';
  const lanUrls = lanEnabled ? listLanIpv4().map((ip) => `http://${ip}:${actualPort}`) : [];
  const localUrl = `http://127.0.0.1:${actualPort}`;

  if (!quiet) {
    console.log('\n==============================================================');
    console.log('  KhoaHoc3D THCS — Self-Hosted Server (Node.js + SQLite)');
    console.log('==============================================================');
    console.log(`  Local:        ${localUrl}`);
    if (lanEnabled) {
      for (const u of lanUrls) console.log(`  LAN (Wi-Fi):  ${u}`);
    } else {
      console.log('  LAN (Wi-Fi):  Dang tat (chi chay cuc bo 127.0.0.1)');
    }
    console.log(`  Database:     ${DB_PATH}`);
    console.log(
      `  AI Tutor:     ${CONFIG.openRouterKey ? `OpenRouter (${CONFIG.openRouterModel})` : 'Che do Offline Fallback (them OPENROUTER_API_KEY vao .env de bat AI)'}`
    );
    console.log(`  Ma moi GV:    ${CONFIG.teacherInviteCode}`);
    console.log('  Tai khoan mau:');
    console.log('    - Giao vien: giaovien / GiaoVien@123');
    console.log('    - Hoc sinh:  hocsinh  / HocSinh@123  (Ma lop mau: KHTN9A)');
    console.log('  Mo ra Internet (HTTPS):');
    console.log(`    cloudflared tunnel --url ${localUrl}`);
    console.log('==============================================================\n');
  }

  const stop = () =>
    new Promise((resolve) => {
      try {
        server.closeAllConnections?.();
      } catch {
        // ignore
      }
      server.close(() => resolve());
    });

  return {
    server,
    host,
    port: actualPort,
    lanEnabled,
    localUrl,
    lanUrls,
    dataDir: CONFIG.dataDir,
    dbPath: DB_PATH,
    teacherInviteCode: CONFIG.teacherInviteCode,
    stop
  };
}

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  startAppServer().catch((err) => {
    console.error(`\n[LOI] ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  });
}
