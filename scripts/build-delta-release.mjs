import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const PRIV_PATH = path.join(ROOT, 'keys', 'update-private.pem');
const OUT_DIR = path.join(ROOT, 'updates-publish');
const BLOBS_DIR = path.join(OUT_DIR, 'blobs');

function getArg(name, fallback = '') {
  const prefix = `--${name}=`;
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
}

const contentVersion = getArg('version', PKG.version);
const minShellVersion = getArg('min-shell', '1.0.0');
const notes = getArg('notes', `Cập nhật KhoaHoc3D THCS v${contentVersion}`);

if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) {
  console.error('[Delta] Chưa tìm thấy dist/index.html. Hãy chạy "npm run build" trước.');
  process.exit(1);
}

if (!fs.existsSync(PRIV_PATH)) {
  console.error(`[Delta] Chưa tìm thấy khóa bí mật Ed25519 tại: ${PRIV_PATH}`);
  console.error('[Delta] Hãy chạy "npm run update:keygen" trước.');
  process.exit(1);
}

const privateKey = crypto.createPrivateKey(fs.readFileSync(PRIV_PATH, 'utf8'));
fs.mkdirSync(BLOBS_DIR, { recursive: true });

function walkFiles(dirAbs, relPrefix, outList) {
  const entries = fs.readdirSync(dirAbs, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name.endsWith('.map')) continue;
    const abs = path.join(dirAbs, entry.name);
    const rel = `${relPrefix}/${entry.name}`;
    if (entry.isDirectory()) {
      walkFiles(abs, rel, outList);
    } else if (entry.isFile()) {
      outList.push({ abs, rel });
    }
  }
}

const targets = [];
walkFiles(path.join(ROOT, 'dist'), 'dist', targets);
walkFiles(path.join(ROOT, 'server'), 'server', targets);

const filesMap = {};
let totalBytes = 0;
let totalGzBytes = 0;
let newBlobs = 0;
let reusedBlobs = 0;

for (const { abs, rel } of targets) {
  const raw = fs.readFileSync(abs);
  const sha256 = crypto.createHash('sha256').update(raw).digest('hex');
  const blobPath = path.join(BLOBS_DIR, `${sha256}.gz`);

  let gzSize = 0;
  if (fs.existsSync(blobPath)) {
    gzSize = fs.statSync(blobPath).size;
    reusedBlobs += 1;
  } else {
    const gz = zlib.gzipSync(raw, { level: 9 });
    fs.writeFileSync(blobPath, gz);
    gzSize = gz.length;
    newBlobs += 1;
  }

  filesMap[rel] = { size: raw.length, gzSize, sha256 };
  totalBytes += raw.length;
  totalGzBytes += gzSize;
}

const payload = {
  schema: 1,
  contentVersion,
  minShellVersion,
  publishedAt: new Date().toISOString(),
  notes,
  totalFiles: targets.length,
  totalBytes,
  totalGzBytes,
  files: filesMap
};

// Sign the exact canonical JSON string so signature verification is deterministic across runtimes
const payloadJson = JSON.stringify(payload);
const signature = crypto.sign(null, Buffer.from(payloadJson, 'utf8'), privateKey).toString('base64');

const manifestOut = {
  algorithm: 'ed25519',
  payloadJson,
  signature
};

fs.writeFileSync(path.join(OUT_DIR, 'delta-manifest.json'), JSON.stringify(manifestOut, null, 2), 'utf8');

console.log('==============================================================');
console.log('  DONG GOI BAN CAP NHAT DELTA THANH CONG (ED25519 SIGNED)');
console.log('==============================================================');
console.log(`  Phien ban noi dung : v${contentVersion} (yeu cau vo .exe >= v${minShellVersion})`);
console.log(`  Ghi chu            : ${notes}`);
console.log(`  Tong so tep        : ${targets.length} tep (${(totalBytes / 1024).toFixed(1)} KB goc / ${(totalGzBytes / 1024).toFixed(1)} KB gzip)`);
console.log(`  Blob moi tao       : ${newBlobs} tep | Tai su dung tu ban cu: ${reusedBlobs} tep`);
console.log(`  Thu muc phat hanh  : ${OUT_DIR}`);
console.log('==============================================================');
