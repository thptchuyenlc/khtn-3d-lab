import { app } from 'electron';
import updaterPkg from 'electron-updater';

const { autoUpdater } = updaterPkg;

let configured = false;
let shellReadyToInstall = false;
let progressForwarder = null;

function ensureConfigured() {
  if (configured) return;
  configured = true;
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.allowDowngrade = false;
  // Explicitly keep differential .blockmap download enabled so Setup .exe only downloads changed blocks
  autoUpdater.disableDifferentialDownload = false;

  autoUpdater.on('download-progress', (p) => {
    progressForwarder?.({
      tier: 'shell',
      phase: 'downloading',
      percent: Math.round(p.percent || 0),
      downloadedBytes: Number(p.transferred || 0),
      totalDownloadBytes: Number(p.total || 0),
      bytesPerSecond: Number(p.bytesPerSecond || 0)
    });
  });

  autoUpdater.on('update-downloaded', () => {
    shellReadyToInstall = true;
    progressForwarder?.({
      tier: 'shell',
      phase: 'ready',
      percent: 100,
      downloadedBytes: 0,
      totalDownloadBytes: 0
    });
  });
}

export function isShellUpdaterSupported() {
  const isPortable = Boolean(process.env.PORTABLE_EXECUTABLE_FILE);
  if (!app.isPackaged) {
    return { supported: false, isPortable, reason: 'Chế độ phát triển (dev) không chạy cập nhật nhân .exe.' };
  }
  if (isPortable) {
    return {
      supported: false,
      isPortable: true,
      reason: 'Bản Portable dùng Cập nhật Delta từng file (Tầng 1) tự động. Khi cần nâng cấp nhân Electron, tải bản Portable mới từ GitHub Releases.'
    };
  }
  return { supported: true, isPortable: false };
}

export async function checkShellUpdate({ customGenericUrl } = {}) {
  const cap = isShellUpdaterSupported();
  if (!cap.supported) {
    return { supported: false, isPortable: cap.isPortable, hasUpdate: false, reason: cap.reason };
  }

  ensureConfigured();

  // If user configured a custom LAN/Cloudflare /updates server, check generic feed there; otherwise use GitHub Releases
  if (customGenericUrl && !customGenericUrl.includes('raw.githubusercontent.com')) {
    autoUpdater.setFeedURL({
      provider: 'generic',
      url: customGenericUrl.replace(/\/+$/, '')
    });
  } else {
    autoUpdater.setFeedURL({
      provider: 'github',
      owner: 'thptchuyenlc',
      repo: 'khtn-3d-lab',
      releaseType: 'release'
    });
  }

  const res = await autoUpdater.checkForUpdates();
  const info = res?.updateInfo;
  if (!info || !info.version || info.version === app.getVersion()) {
    return {
      supported: true,
      isPortable: false,
      hasUpdate: false,
      latestVersion: info?.version || app.getVersion()
    };
  }

  return {
    supported: true,
    isPortable: false,
    hasUpdate: true,
    latestVersion: info.version,
    releaseDate: info.releaseDate,
    releaseNotes: typeof info.releaseNotes === 'string' ? info.releaseNotes : ''
  };
}

export async function downloadShellUpdate(onProgress) {
  const cap = isShellUpdaterSupported();
  if (!cap.supported) {
    throw new Error(cap.reason || 'Không hỗ trợ cập nhật .exe trên phiên bản này.');
  }
  ensureConfigured();
  shellReadyToInstall = false;
  progressForwarder = onProgress;
  await autoUpdater.downloadUpdate();
  return { ok: true, ready: shellReadyToInstall };
}

export function installShellUpdateNow() {
  if (!shellReadyToInstall) {
    throw new Error('Chưa tải xong gói cập nhật nhân .exe.');
  }
  autoUpdater.quitAndInstall(false, true);
}
