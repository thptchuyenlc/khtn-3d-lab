import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const RELEASE_DIR = path.join(ROOT, 'release');
const UPDATES_DIR = path.join(ROOT, 'updates-publish');

if (!fs.existsSync(RELEASE_DIR)) {
  console.error('[LAN Sync] Chưa tìm thấy thư mục release/. Hãy chạy "npm run desktop:build" trước.');
  process.exit(1);
}

fs.mkdirSync(UPDATES_DIR, { recursive: true });

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const ver = pkg.version;
const candidates = [
  'latest.yml',
  `KhoaHoc3D-THCS-Setup-${ver}.exe`,
  `KhoaHoc3D-THCS-Setup-${ver}.exe.blockmap`,
  `KhoaHoc3D-THCS-Portable-${ver}.exe`
];

let copied = 0;
for (const name of candidates) {
  const src = path.join(RELEASE_DIR, name);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(UPDATES_DIR, name));
    copied += 1;
    console.log(`[LAN Sync] Da dong bo: updates-publish/${name}`);
  }
}

console.log(`[LAN Sync] Hoan tat dong bo ${copied} tep bo cai v${ver} cho may chu LAN (/updates/).`);
