import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { CONFIG, ROOT_DIR } from './env.mjs';

function pad2(n) {
  return String(n).padStart(2, '0');
}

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

const dbPath = path.join(CONFIG.dataDir, 'khoahoc3d.db');
const uploadsDir = path.join(CONFIG.dataDir, 'uploads');
const backupRoot = path.join(ROOT_DIR, 'backups');
const targetDir = path.join(backupRoot, `backup_${stamp}`);

if (!fs.existsSync(dbPath)) {
  console.error(`[Backup] Chưa tìm thấy cơ sở dữ liệu tại: ${dbPath}`);
  console.error('[Backup] Hãy khởi chạy máy chủ ít nhất 1 lần trước khi sao lưu.');
  process.exit(1);
}

fs.mkdirSync(targetDir, { recursive: true });
const targetDbPath = path.join(targetDir, 'khoahoc3d.db');

const db = new DatabaseSync(dbPath);
try {
  db.exec('PRAGMA busy_timeout = 5000;');
  // Consistent online snapshot even when WAL mode is active under live writes
  db.prepare('VACUUM INTO ?').run(targetDbPath);
} finally {
  db.close();
}

let copiedUploads = 0;
if (fs.existsSync(uploadsDir)) {
  const targetUploads = path.join(targetDir, 'uploads');
  fs.mkdirSync(targetUploads, { recursive: true });
  for (const entry of fs.readdirSync(uploadsDir)) {
    const src = path.join(uploadsDir, entry);
    const dst = path.join(targetUploads, entry);
    if (fs.statSync(src).isFile()) {
      fs.copyFileSync(src, dst);
      copiedUploads += 1;
    }
  }
}

const sizeKb = (fs.statSync(targetDbPath).size / 1024).toFixed(1);
console.log('==========================================================');
console.log('  SAO LƯU DỮ LIỆU KHOAHOC3D THCS THÀNH CÔNG');
console.log('==========================================================');
console.log(`  Thư mục sao lưu : ${targetDir}`);
console.log(`  File CSDL SQLite: khoahoc3d.db (${sizeKb} KB)`);
console.log(`  Ảnh 3D học sinh : ${copiedUploads} tệp`);
console.log('==========================================================');
