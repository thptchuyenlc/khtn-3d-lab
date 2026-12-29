import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..');

/** Loads key=value pairs from one or more .env files into process.env without overwriting existing env vars. */
export function loadDotEnv(extraPaths = []) {
  const candidates = [];
  if (process.env.KHOAHOC_ENV_PATHS) {
    for (const p of process.env.KHOAHOC_ENV_PATHS.split(path.delimiter)) {
      if (p.trim()) candidates.push(p.trim());
    }
  }
  for (const p of extraPaths) {
    if (p) candidates.push(p);
  }
  candidates.push(path.join(ROOT_DIR, '.env'));

  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    let raw = '';
    try {
      raw = fs.readFileSync(envPath, 'utf8');
    } catch {
      continue;
    }
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

loadDotEnv();

export const CONFIG = {
  port: Number(process.env.PORT || 3800),
  host: process.env.HOST || '0.0.0.0',
  dataDir: path.resolve(ROOT_DIR, process.env.DATA_DIR || 'data'),
  distDir: process.env.DIST_DIR ? path.resolve(process.env.DIST_DIR) : path.join(ROOT_DIR, 'dist'),
  updatesDir: process.env.UPDATES_DIR ? path.resolve(process.env.UPDATES_DIR) : path.join(ROOT_DIR, 'updates-publish'),
  teacherInviteCode: (process.env.TEACHER_INVITE_CODE || 'GV-KHTN2026').trim(),
  openRouterKey: (process.env.OPENROUTER_API_KEY || '').trim(),
  openRouterModel: (process.env.OPENROUTER_MODEL || 'deepseek/deepseek-chat-v3-0324').trim(),
  sessionDays: Math.max(1, Number(process.env.SESSION_DAYS || 14))
};
