import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { CONFIG } from './env.mjs';

fs.mkdirSync(CONFIG.dataDir, { recursive: true });
export const UPLOADS_DIR = path.join(CONFIG.dataDir, 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const DB_PATH = path.join(CONFIG.dataDir, 'khoahoc3d.db');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS users (
    uid TEXT PRIMARY KEY,
    user_code TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('student', 'teacher')),
    school TEXT NOT NULL DEFAULT '',
    class_name TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    uid TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_sessions_uid ON sessions(uid);

  CREATE TABLE IF NOT EXISTS classes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    grade INTEGER NOT NULL CHECK(grade BETWEEN 6 AND 9),
    join_code TEXT NOT NULL UNIQUE,
    teacher_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_classes_teacher ON classes(teacher_id);

  CREATE TABLE IF NOT EXISTS class_members (
    class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    joined_at TEXT NOT NULL,
    PRIMARY KEY (class_id, student_id)
  );
  CREATE INDEX IF NOT EXISTS idx_members_student ON class_members(student_id);

  CREATE TABLE IF NOT EXISTS assignments (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    teacher_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    experiment_id TEXT NOT NULL,
    subject TEXT NOT NULL CHECK(subject IN ('physics', 'chemistry', 'biology')),
    grade INTEGER NOT NULL CHECK(grade BETWEEN 6 AND 9),
    lesson_code TEXT NOT NULL,
    due_at TEXT NOT NULL,
    table_json TEXT NOT NULL,
    calculations_json TEXT NOT NULL,
    report_sections_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_assignments_class ON assignments(class_id);
  CREATE INDEX IF NOT EXISTS idx_assignments_teacher ON assignments(teacher_id);

  CREATE TABLE IF NOT EXISTS submissions (
    id TEXT PRIMARY KEY,
    assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    class_id TEXT NOT NULL,
    student_id TEXT NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK(status IN ('draft', 'submitted', 'graded')),
    table_values_json TEXT NOT NULL,
    calc_answers_json TEXT NOT NULL,
    report_json TEXT NOT NULL,
    snapshot_file TEXT,
    score REAL,
    feedback TEXT,
    submitted_at TEXT,
    graded_at TEXT,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_submissions_assignment ON submissions(assignment_id);
  CREATE INDEX IF NOT EXISTS idx_submissions_student ON submissions(student_id);
`);

/**
 * Incremental SQLite schema migration runner.
 * Whenever SCHEMA_VERSION increases in future app updates, the database is
 * backed up automatically before applying ALTER TABLE / CREATE TABLE changes.
 */
const SCHEMA_VERSION = 1;
const MIGRATIONS = [
  // Example for future version 2:
  // { version: 2, run: (database) => database.exec('ALTER TABLE assignments ADD COLUMN ...;') }
];

function runSchemaMigrations() {
  const current = Number(db.prepare('PRAGMA user_version').get()?.user_version ?? 0);
  if (current === 0) {
    db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
    return;
  }
  if (current >= SCHEMA_VERSION) return;

  // Auto-backup live database before modifying schema
  try {
    const preMigDir = path.join(CONFIG.dataDir, 'pre-migration-backups');
    backupDatabase(preMigDir);
  } catch {
    // non-fatal if directory read-only
  }

  for (const mig of MIGRATIONS) {
    if (mig.version > current && mig.version <= SCHEMA_VERSION) {
      db.exec('BEGIN IMMEDIATE');
      try {
        mig.run(db);
        db.exec(`PRAGMA user_version = ${mig.version}`);
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    }
  }
}

runSchemaMigrations();

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexHash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hexHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function timingSafeEqualsStr(a, b) {
  const ba = Buffer.from(String(a || ''), 'utf8');
  const bb = Buffer.from(String(b || ''), 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export function randomCode(len = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) out += chars[bytes[i] % chars.length];
  return out;
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function mapUserRow(row) {
  if (!row) return null;
  return {
    uid: row.uid,
    userCode: row.user_code,
    username: row.username,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    school: row.school,
    className: row.class_name,
    createdAt: row.created_at
  };
}

export function createSession(uid) {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const exp = new Date(now.getTime() + CONFIG.sessionDays * 86400 * 1000);
  db.prepare('INSERT INTO sessions (token_hash, uid, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
    tokenHash,
    uid,
    exp.toISOString(),
    now.toISOString()
  );
  return { rawToken, expiresAt: exp };
}

export function getUserBySessionToken(rawToken) {
  if (!rawToken) return null;
  const row = db
    .prepare(
      `SELECT u.*, s.expires_at
       FROM sessions s
       JOIN users u ON u.uid = s.uid
       WHERE s.token_hash = ?`
    )
    .get(hashToken(rawToken));
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(rawToken));
    return null;
  }
  return mapUserRow(row);
}

export function revokeSession(rawToken) {
  if (!rawToken) return;
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(rawToken));
}

export function safeDeleteUploadFile(filename) {
  if (!filename || !/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png)$/.test(filename)) return;
  const full = path.join(UPLOADS_DIR, filename);
  if (fs.existsSync(full)) {
    try {
      fs.unlinkSync(full);
    } catch {
      // ignore
    }
  }
}

/** Creates an atomic online SQLite snapshot (VACUUM INTO) plus student 3D uploads copy. */
export function backupDatabase(backupRootDir) {
  const pad2 = (n) => String(n).padStart(2, '0');
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    pad2(now.getMonth() + 1),
    pad2(now.getDate()),
    '_',
    pad2(now.getHours()),
    pad2(now.getMinutes()),
    pad2(now.getSeconds())
  ].join('');

  const targetDir = path.join(backupRootDir, `backup_${stamp}`);
  fs.mkdirSync(targetDir, { recursive: true });
  const targetDbPath = path.join(targetDir, 'khoahoc3d.db');

  db.prepare('VACUUM INTO ?').run(targetDbPath);

  let copiedUploads = 0;
  if (fs.existsSync(UPLOADS_DIR)) {
    const targetUploads = path.join(targetDir, 'uploads');
    fs.mkdirSync(targetUploads, { recursive: true });
    for (const entry of fs.readdirSync(UPLOADS_DIR)) {
      const src = path.join(UPLOADS_DIR, entry);
      const dst = path.join(targetUploads, entry);
      if (fs.statSync(src).isFile()) {
        fs.copyFileSync(src, dst);
        copiedUploads += 1;
      }
    }
  }

  return {
    targetDir,
    targetDbPath,
    sizeKb: Number((fs.statSync(targetDbPath).size / 1024).toFixed(1)),
    copiedUploads
  };
}

let dbClosed = false;
export function closeDatabase() {
  if (dbClosed) return;
  dbClosed = true;
  try {
    db.close();
  } catch {
    // ignore
  }
}

/** Seed default Teacher & Student + sample Class 9A & Ohm assignment once on fresh DB. */
function seedIfEmpty() {
  const count = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (count > 0) return;

  const now = new Date().toISOString();
  const due = new Date(Date.now() + 14 * 86400 * 1000).toISOString();

  const teacherId = 'usr-teacher-seed';
  const studentId = 'usr-student-seed';

  const insUser = db.prepare(
    `INSERT INTO users (uid, user_code, username, email, display_name, role, school, class_name, password_hash, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  insUser.run(
    teacherId,
    'KH-GV0001',
    'giaovien',
    'giaovien@khoahoc3d.local',
    'Giáo viên KHTN',
    'teacher',
    'Trường THCS KhoaHoc3D',
    'Tổ Khoa học tự nhiên',
    hashPassword('GiaoVien@123'),
    now,
    now
  );

  insUser.run(
    studentId,
    'KH-HS0001',
    'hocsinh',
    'hocsinh@khoahoc3d.local',
    'Nguyễn An (HS 9A)',
    'student',
    'Trường THCS KhoaHoc3D',
    '9A',
    hashPassword('HocSinh@123'),
    now,
    now
  );

  const classId = 'cls-seed-9a';
  db.prepare(
    'INSERT INTO classes (id, name, grade, join_code, teacher_id, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(classId, '9A', 9, 'KHTN9A', teacherId, now);

  db.prepare('INSERT INTO class_members (class_id, student_id, joined_at) VALUES (?, ?, ?)').run(
    classId,
    studentId,
    now
  );

  const defaultTable = {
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
  };
  const defaultCalcs = [{ id: 'c1', label: 'Tính công suất điện ở lần đo 3', formulaHint: 'P = U · I', unit: 'W' }];
  const defaultSections = ['objective', 'observation', 'explanation', 'conclusion'];

  db.prepare(
    `INSERT INTO assignments (id, title, teacher_id, class_id, experiment_id, subject, grade, lesson_code, due_at, table_json, calculations_json, report_sections_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'asg-seed-ohm',
    'Thực hành Định luật Ohm — Đo I theo U và R',
    teacherId,
    classId,
    'khtn9-ly-dinh-luat-ohm',
    'physics',
    9,
    'Bài 11',
    due,
    JSON.stringify(defaultTable),
    JSON.stringify(defaultCalcs),
    JSON.stringify(defaultSections),
    now
  );
}

seedIfEmpty();
