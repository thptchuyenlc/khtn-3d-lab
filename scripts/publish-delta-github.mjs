import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'updates-publish');

// Step 1: Build & sign delta manifest + blobs
const forwardArgs = process.argv.slice(2);
execFileSync(process.execPath, [path.join(__dirname, 'build-delta-release.mjs'), ...forwardArgs], {
  cwd: ROOT,
  stdio: 'inherit'
});

const manifestRaw = JSON.parse(fs.readFileSync(path.join(OUT_DIR, 'delta-manifest.json'), 'utf8'));
const payload = JSON.parse(manifestRaw.payloadJson);

// Step 2: Push updates-publish/ to the dedicated `updates` branch without touching `main`
const remoteUrl = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT, encoding: 'utf8' }).trim();
const readGitConfig = (key, fallback) => {
  try {
    return execFileSync('git', ['config', '--get', key], { cwd: ROOT, encoding: 'utf8' }).trim() || fallback;
  } catch {
    return fallback;
  }
};
const gitUserName = readGitConfig('user.name', 'KhoaHoc3D Release');
const gitUserEmail = readGitConfig('user.email', 'release@khoahoc3d.local');
const tmpRepo = fs.mkdtempSync(path.join(os.tmpdir(), 'kh3d-updates-'));

function git(args, cwd = tmpRepo) {
  return execFileSync('git', args, { cwd, stdio: 'inherit' });
}

try {
  // Try cloning existing updates branch so Git only uploads newly added blobs!
  let hasRemoteUpdates = false;
  try {
    execFileSync('git', ['ls-remote', '--exit-code', '--heads', remoteUrl, 'updates'], {
      cwd: ROOT,
      stdio: 'ignore'
    });
    hasRemoteUpdates = true;
  } catch {
    hasRemoteUpdates = false;
  }

  if (hasRemoteUpdates) {
    git(['clone', '--depth', '1', '--branch', 'updates', remoteUrl, tmpRepo], ROOT);
    git(['config', 'http.sslBackend', 'openssl']);
  } else {
    git(['init']);
    git(['checkout', '-b', 'updates']);
    git(['remote', 'add', 'origin', remoteUrl]);
    git(['config', 'http.sslBackend', 'openssl']);
  }
  git(['config', 'user.name', gitUserName]);
  git(['config', 'user.email', gitUserEmail]);

  // Copy manifest & incremental blobs (keep existing old blobs so older clients never hit 404)
  fs.mkdirSync(path.join(tmpRepo, 'blobs'), { recursive: true });
  fs.copyFileSync(path.join(OUT_DIR, 'delta-manifest.json'), path.join(tmpRepo, 'delta-manifest.json'));
  for (const name of fs.readdirSync(path.join(OUT_DIR, 'blobs'))) {
    const dst = path.join(tmpRepo, 'blobs', name);
    if (!fs.existsSync(dst)) {
      fs.copyFileSync(path.join(OUT_DIR, 'blobs', name), dst);
    }
  }

  git(['add', '-A']);
  const status = execFileSync('git', ['status', '--porcelain'], { cwd: tmpRepo, encoding: 'utf8' }).trim();
  if (!status) {
    console.log('\n[Publish] Khong co thay doi moi so voi nhanh updates tren GitHub.');
  } else {
    git(['commit', '-m', `release(delta): v${payload.contentVersion} — ${payload.notes}`]);
    git(['push', '-u', 'origin', 'updates']);
    console.log('\n==============================================================');
    console.log(`  DA PHAT HANH DELTA v${payload.contentVersion} LEN NHANH GITHUB "updates"`);
    console.log('==============================================================');
  }
} finally {
  fs.rmSync(tmpRepo, { recursive: true, force: true });
}
