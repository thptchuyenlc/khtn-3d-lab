import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function getArg(name, fallback = '') {
  const prefix = `--${name}=`;
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
}

const version = getArg('version').replace(/^v/, '').trim();
const notes = getArg('notes', `Phat hanh KhoaHoc3D THCS v${version}`);
const minShell = getArg('min-shell', '1.0.0');

if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error('Cach dung: npm run release:all -- --version=1.0.2 --notes="Mo ta phien ban"');
  process.exit(1);
}

const run = (cmd, args) =>
  execFileSync(cmd, args, {
    cwd: ROOT,
    stdio: 'inherit',
    shell: process.platform === 'win32' && cmd === 'npm'
  });

// 1. Update package.json & package-lock.json version cleanly without auto-tagging yet
run('npm', ['version', version, '--no-git-tag-version', '--allow-same-version']);

// 2. Build production frontend
run('npm', ['run', 'build']);

// 3. Sign & publish lightweight Delta bundle to GitHub `updates` branch (existing PCs download ~KB only!)
run(process.execPath, [
  path.join(__dirname, 'publish-delta-github.mjs'),
  `--version=${version}`,
  `--min-shell=${minShell}`,
  `--notes=${notes}`
]);

// 4. Commit version bump + push main + push tag v<version> -> triggers GitHub Actions to build .exe for NEW users!
run('git', ['add', 'package.json', 'package-lock.json']);
const dirty = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).trim();
if (dirty) {
  run('git', ['commit', '-m', `chore(release): v${version} — ${notes}`]);
}
run('git', ['push', 'origin', 'main']);

const tag = `v${version}`;
const existingTag = execFileSync('git', ['tag', '-l', tag], { cwd: ROOT, encoding: 'utf8' }).trim();
if (!existingTag) {
  run('git', ['tag', '-a', tag, '-m', `KhoaHoc3D THCS ${tag}: ${notes}`]);
}
run('git', ['push', 'origin', tag]);

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
console.log('\n====================================================================');
console.log(`  HOAN TAT PHAT HANH KEP KHOAHOC3D THCS v${pkg.version}`);
console.log('====================================================================');
console.log('  1. May da cai (Delta ~KB):   Da day len nhanh GitHub "updates"');
console.log('  2. Nguoi dung moi (.exe):    GitHub Actions dang tu build & dang len:');
console.log('     https://github.com/thptchuyenlc/khtn-3d-lab/releases/latest');
console.log('====================================================================\n');
