import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { UPDATE_PUBLIC_KEY_PEM } from './updatePublicKey.mjs';

export const DEFAULT_DELTA_URL = 'https://raw.githubusercontent.com/thptchuyenlc/khtn-3d-lab/updates';

export function compareSemver(a, b) {
  const pa = String(a || '0.0.0').replace(/^v/, '').split('-')[0].split('.').map((x) => Number(x) || 0);
  const pb = String(b || '0.0.0').replace(/^v/, '').split('-')[0].split('.').map((x) => Number(x) || 0);
  for (let i = 0; i < 3; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

function getPatchPaths(userDataDir) {
  const root = path.join(userDataDir, 'patches');
  return {
    root,
    blobsDir: path.join(root, 'blobs'),
    releasesDir: path.join(root, 'releases'),
    activeFile: path.join(root, 'active.json')
  };
}

function atomicWriteJson(filePath, obj) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

function validateSafeRelPath(rel) {
  if (typeof rel !== 'string' || !rel) return false;
  if (rel.includes('\\') || rel.includes('\0') || rel.startsWith('/')) return false;
  const parts = rel.split('/');
  if (parts.some((p) => !p || p === '.' || p === '..')) return false;
  return parts[0] === 'dist' || parts[0] === 'server';
}

function verifySignedManifest(rawJson) {
  if (!rawJson || typeof rawJson !== 'object') {
    throw new Error('Tệp delta-manifest.json không hợp lệ.');
  }
  if (rawJson.algorithm !== 'ed25519' || typeof rawJson.payloadJson !== 'string' || typeof rawJson.signature !== 'string') {
    throw new Error('Thiếu chữ ký số Ed25519 trong delta-manifest.json.');
  }

  const publicKey = crypto.createPublicKey(UPDATE_PUBLIC_KEY_PEM);
  const ok = crypto.verify(
    null,
    Buffer.from(rawJson.payloadJson, 'utf8'),
    publicKey,
    Buffer.from(rawJson.signature, 'base64')
  );
  if (!ok) {
    throw new Error('Chữ ký số Ed25519 của bản cập nhật KHÔNG HỢP LỆ! Đã chặn để bảo vệ máy tính.');
  }

  const payload = JSON.parse(rawJson.payloadJson);
  if (payload.schema !== 1 || !payload.contentVersion || !payload.files || typeof payload.files !== 'object') {
    throw new Error('Cấu trúc dữ liệu manifest cập nhật không hợp lệ.');
  }

  for (const [rel, meta] of Object.entries(payload.files)) {
    if (!validateSafeRelPath(rel)) {
      throw new Error(`Đường dẫn tệp không an toàn trong manifest: ${rel}`);
    }
    if (!meta || !/^[a-f0-9]{64}$/.test(String(meta.sha256 || ''))) {
      throw new Error(`Mã băm SHA-256 không hợp lệ cho tệp: ${rel}`);
    }
  }
  return payload;
}

function walkDirSafe(dirAbs, relPrefix, outList) {
  if (!fs.existsSync(dirAbs)) return;
  for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true })) {
    const abs = path.join(dirAbs, entry.name);
    const rel = `${relPrefix}/${entry.name}`;
    if (entry.isDirectory()) {
      walkDirSafe(abs, rel, outList);
    } else if (entry.isFile()) {
      outList.push({ abs, rel });
    }
  }
}

/** Builds a lookup map of sha256 -> local file path from currently active dist/server + cached blobs. */
function buildLocalHashIndex({ activeDistDir, activeServerDir, blobsDir }) {
  const hashMap = new Map();

  if (fs.existsSync(blobsDir)) {
    for (const entry of fs.readdirSync(blobsDir)) {
      if (/^[a-f0-9]{64}$/.test(entry)) {
        hashMap.set(entry, path.join(blobsDir, entry));
      }
    }
  }

  const activeFiles = [];
  walkDirSafe(activeDistDir, 'dist', activeFiles);
  walkDirSafe(activeServerDir, 'server', activeFiles);

  for (const { abs } of activeFiles) {
    try {
      const buf = fs.readFileSync(abs);
      const sha = crypto.createHash('sha256').update(buf).digest('hex');
      if (!hashMap.has(sha)) hashMap.set(sha, abs);
    } catch {
      // ignore unreadable entries
    }
  }
  return hashMap;
}

/**
 * Resolves whether to boot from a verified Delta patch or fall back to built-in app.asar.
 * Automatically disables a patch after 2 consecutive boot failures (auto-rollback).
 */
export function resolveActiveBundle({ appRoot, userDataDir, shellVersion }) {
  const fallback = {
    isPatched: false,
    contentVersion: shellVersion,
    distDir: path.join(appRoot, 'dist'),
    serverDir: path.join(appRoot, 'server'),
    releaseDir: null
  };

  const { activeFile } = getPatchPaths(userDataDir);
  if (!fs.existsSync(activeFile)) return fallback;

  try {
    const active = JSON.parse(fs.readFileSync(activeFile, 'utf8'));
    if (!active?.releaseDir || !active?.contentVersion) return fallback;
    if (Number(active.bootFailures || 0) >= 2) return fallback;
    if (compareSemver(shellVersion, active.minShellVersion || '1.0.0') < 0) return fallback;

    const distDir = path.join(active.releaseDir, 'dist');
    const serverDir = path.join(active.releaseDir, 'server');
    if (!fs.existsSync(path.join(distDir, 'index.html')) || !fs.existsSync(path.join(serverDir, 'index.mjs'))) {
      return fallback;
    }

    // Optimistically record a boot attempt; reset to 0 by markBootHealthy() once UI finishes loading
    atomicWriteJson(activeFile, { ...active, bootFailures: Number(active.bootFailures || 0) + 1 });

    return {
      isPatched: true,
      contentVersion: active.contentVersion,
      distDir,
      serverDir,
      releaseDir: active.releaseDir
    };
  } catch {
    return fallback;
  }
}

export function markBootHealthy(userDataDir) {
  const { activeFile } = getPatchPaths(userDataDir);
  if (!fs.existsSync(activeFile)) return;
  try {
    const active = JSON.parse(fs.readFileSync(activeFile, 'utf8'));
    if (active.bootFailures !== 0) {
      atomicWriteJson(activeFile, { ...active, bootFailures: 0, lastHealthyAt: new Date().toISOString() });
    }
  } catch {
    // ignore
  }
}

export function rollbackPatch(userDataDir) {
  const { activeFile } = getPatchPaths(userDataDir);
  if (fs.existsSync(activeFile)) {
    try {
      fs.unlinkSync(activeFile);
    } catch {
      // ignore
    }
  }
}

async function fetchWithTimeout(url, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'Cache-Control': 'no-cache' }
    });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

function normalizeBaseUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return DEFAULT_DELTA_URL;
  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Địa chỉ nguồn cập nhật phải bắt đầu bằng https:// hoặc http://');
  }
  return trimmed;
}

export async function checkDeltaUpdate({
  updateBaseUrl,
  currentContentVersion,
  shellVersion,
  activeDistDir,
  activeServerDir,
  userDataDir
}) {
  const baseUrl = normalizeBaseUrl(updateBaseUrl);
  const manifestUrl = `${baseUrl}/delta-manifest.json?t=${Date.now()}`;
  const res = await fetchWithTimeout(manifestUrl, 15000);
  if (!res.ok) {
    throw new Error(`Không tải được manifest cập nhật (HTTP ${res.status}) từ ${baseUrl}`);
  }

  const rawManifest = await res.json();
  const payload = verifySignedManifest(rawManifest);

  const cmp = compareSemver(payload.contentVersion, currentContentVersion);
  if (cmp <= 0) {
    return {
      hasUpdate: false,
      upToDate: true,
      requiresShellUpdate: false,
      currentContentVersion,
      latestContentVersion: payload.contentVersion,
      publishedAt: payload.publishedAt,
      notes: payload.notes
    };
  }

  if (compareSemver(shellVersion, payload.minShellVersion || '1.0.0') < 0) {
    return {
      hasUpdate: true,
      upToDate: false,
      requiresShellUpdate: true,
      currentContentVersion,
      latestContentVersion: payload.contentVersion,
      minShellVersion: payload.minShellVersion,
      publishedAt: payload.publishedAt,
      notes: payload.notes
    };
  }

  const { blobsDir } = getPatchPaths(userDataDir);
  const localIndex = buildLocalHashIndex({ activeDistDir, activeServerDir, blobsDir });

  const missingBlobsMap = new Map();
  let reusedFiles = 0;
  let changedFiles = 0;
  let totalBytes = 0;

  for (const [, meta] of Object.entries(payload.files)) {
    totalBytes += Number(meta.size || 0);
    if (localIndex.has(meta.sha256)) {
      reusedFiles += 1;
    } else {
      changedFiles += 1;
      if (!missingBlobsMap.has(meta.sha256)) {
        missingBlobsMap.set(meta.sha256, Number(meta.gzSize || meta.size || 0));
      }
    }
  }

  let downloadBytes = 0;
  for (const gzSize of missingBlobsMap.values()) downloadBytes += gzSize;
  const savedPercent = totalBytes > 0 ? Math.max(0, Math.min(99.9, Number((((totalBytes - downloadBytes) / totalBytes) * 100).toFixed(1)))) : 0;

  return {
    hasUpdate: true,
    upToDate: false,
    requiresShellUpdate: false,
    currentContentVersion,
    latestContentVersion: payload.contentVersion,
    minShellVersion: payload.minShellVersion || '1.0.0',
    publishedAt: payload.publishedAt,
    notes: payload.notes,
    totalFiles: Object.keys(payload.files).length,
    reusedFiles,
    changedFiles,
    missingBlobsCount: missingBlobsMap.size,
    downloadBytes,
    totalBytes,
    savedPercent,
    baseUrl,
    signedManifest: rawManifest
  };
}

export async function applyDeltaUpdate({
  plan,
  userDataDir,
  activeDistDir,
  activeServerDir,
  onProgress
}) {
  if (!plan?.signedManifest || !plan?.baseUrl) {
    throw new Error('Chưa có kế hoạch cập nhật Delta hợp lệ. Hãy kiểm tra cập nhật trước.');
  }

  // Re-verify Ed25519 signature right before writing anything to disk
  const payload = verifySignedManifest(plan.signedManifest);
  const { blobsDir, releasesDir, activeFile } = getPatchPaths(userDataDir);
  fs.mkdirSync(blobsDir, { recursive: true });
  fs.mkdirSync(releasesDir, { recursive: true });

  const localIndex = buildLocalHashIndex({ activeDistDir, activeServerDir, blobsDir });

  const missingHashes = [];
  const expectedGzMap = new Map();
  for (const meta of Object.values(payload.files)) {
    if (!localIndex.has(meta.sha256) && !expectedGzMap.has(meta.sha256)) {
      missingHashes.push(meta.sha256);
      expectedGzMap.set(meta.sha256, Number(meta.gzSize || meta.size || 0));
    }
  }

  let totalPlannedDownload = 0;
  for (const s of expectedGzMap.values()) totalPlannedDownload += s;

  let actualDownloadedBytes = 0;
  for (let i = 0; i < missingHashes.length; i++) {
    const sha256 = missingHashes[i];
    const blobUrl = `${plan.baseUrl}/blobs/${sha256}.gz`;
    const res = await fetchWithTimeout(blobUrl, 30000);
    if (!res.ok) {
      throw new Error(`Không tải được gói tệp ${sha256.slice(0, 12)} (HTTP ${res.status})`);
    }
    const gzBuf = Buffer.from(await res.arrayBuffer());
    actualDownloadedBytes += gzBuf.length;

    const plainBuf = zlib.gunzipSync(gzBuf);
    const actualSha = crypto.createHash('sha256').update(plainBuf).digest('hex');
    if (actualSha !== sha256) {
      throw new Error(`Tệp tải về bị hỏng hoặc sai mã băm SHA-256 (${sha256.slice(0, 12)})!`);
    }

    const blobDst = path.join(blobsDir, sha256);
    const blobTmp = `${blobDst}.tmp-${process.pid}`;
    fs.writeFileSync(blobTmp, plainBuf);
    fs.renameSync(blobTmp, blobDst);
    localIndex.set(sha256, blobDst);

    onProgress?.({
      tier: 'delta',
      phase: 'downloading',
      doneBlobs: i + 1,
      totalBlobs: missingHashes.length,
      downloadedBytes: actualDownloadedBytes,
      totalDownloadBytes: Math.max(totalPlannedDownload, actualDownloadedBytes),
      percent: missingHashes.length > 0 ? Math.round(((i + 1) / missingHashes.length) * 85) : 85
    });
  }

  onProgress?.({
    tier: 'delta',
    phase: 'applying',
    doneBlobs: missingHashes.length,
    totalBlobs: missingHashes.length,
    downloadedBytes: actualDownloadedBytes,
    totalDownloadBytes: Math.max(totalPlannedDownload, actualDownloadedBytes),
    percent: 90
  });

  // Materialize complete release directory atomically (reusing local files for unchanged blobs!)
  const safeVer = String(payload.contentVersion).replace(/[^a-zA-Z0-9._-]/g, '_');
  const stamp = Date.now();
  const stagingDir = path.join(releasesDir, `.staging-${safeVer}-${stamp}`);
  const finalReleaseDir = path.join(releasesDir, `v${safeVer}-${stamp}`);
  fs.mkdirSync(stagingDir, { recursive: true });

  try {
    for (const [rel, meta] of Object.entries(payload.files)) {
      const srcPath = localIndex.get(meta.sha256);
      if (!srcPath || !fs.existsSync(srcPath)) {
        throw new Error(`Thiếu tệp cục bộ cho ${rel}`);
      }
      const dstPath = path.join(stagingDir, ...rel.split('/'));
      fs.mkdirSync(path.dirname(dstPath), { recursive: true });
      // Read & write handles both real disk files and files inside app.asar seamlessly
      fs.writeFileSync(dstPath, fs.readFileSync(srcPath));
    }

    if (
      !fs.existsSync(path.join(stagingDir, 'dist', 'index.html')) ||
      !fs.existsSync(path.join(stagingDir, 'server', 'index.mjs'))
    ) {
      throw new Error('Bản cập nhật thiếu tệp khởi chạy cốt lõi (dist/index.html hoặc server/index.mjs).');
    }

    fs.renameSync(stagingDir, finalReleaseDir);

    atomicWriteJson(activeFile, {
      contentVersion: payload.contentVersion,
      minShellVersion: payload.minShellVersion || '1.0.0',
      releaseDir: finalReleaseDir,
      notes: payload.notes || '',
      appliedAt: new Date().toISOString(),
      bootFailures: 0
    });
  } catch (err) {
    fs.rmSync(stagingDir, { recursive: true, force: true });
    throw err;
  }

  // Prune old release directories (keep 2 most recent) to save disk space
  try {
    const dirs = fs
      .readdirSync(releasesDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && d.name.startsWith('v'))
      .map((d) => ({ name: d.name, full: path.join(releasesDir, d.name), mtime: fs.statSync(path.join(releasesDir, d.name)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime);
    for (const old of dirs.slice(2)) {
      if (old.full !== finalReleaseDir) {
        fs.rmSync(old.full, { recursive: true, force: true });
      }
    }
  } catch {
    // ignore cleanup error
  }

  onProgress?.({
    tier: 'delta',
    phase: 'ready',
    doneBlobs: missingHashes.length,
    totalBlobs: missingHashes.length,
    downloadedBytes: actualDownloadedBytes,
    totalDownloadBytes: Math.max(totalPlannedDownload, actualDownloadedBytes),
    percent: 100
  });

  return {
    ok: true,
    contentVersion: payload.contentVersion,
    downloadedBytes: actualDownloadedBytes,
    changedFiles: plan.changedFiles,
    reusedFiles: plan.reusedFiles,
    totalFiles: plan.totalFiles,
    savedPercent: plan.savedPercent
  };
}
