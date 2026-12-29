import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..');

/** Loads key=value pairs from .env into process.env without overwriting existing env vars. */
export function loadDotEnv() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf8');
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

loadDotEnv();

export const CONFIG = {
  port: Number(process.env.PORT || 3800),
  host: process.env.HOST || '0.0.0.0',
  dataDir: path.resolve(ROOT_DIR, process.env.DATA_DIR || 'data'),
  distDir: path.join(ROOT_DIR, 'dist'),
  teacherInviteCode: (process.env.TEACHER_INVITE_CODE || 'GV-KHTN2026').trim(),
  openRouterKey: (process.env.OPENROUTER_API_KEY || '').trim(),
  openRouterModel: (process.env.OPENROUTER_MODEL || 'deepseek/deepseek-chat-v3-0324').trim(),
  sessionDays: Math.max(1, Number(process.env.SESSION_DAYS || 14))
};
