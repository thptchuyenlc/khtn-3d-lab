import { app, BrowserWindow, Menu, Tray, clipboard, dialog, ipcMain, nativeImage, shell } from 'electron';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  DEFAULT_DELTA_URL,
  applyDeltaUpdate,
  checkDeltaUpdate,
  markBootHealthy,
  resolveActiveBundle,
  rollbackPatch
} from './deltaUpdater.mjs';
import {
  checkShellUpdate,
  downloadShellUpdate,
  installShellUpdateNow,
  isShellUpdaterSupported
} from './shellUpdater.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.setName('KhoaHoc3D THCS');
if (process.platform === 'win32') {
  app.setAppUserModelId('vn.khoahoc3d.thcs.desktop');
}

// Enforce single desktop instance so double-clicking .exe restores from Tray instead of duplicating server
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  process.exit(0);
}

let mainWindow = null;
let tray = null;
let activeServer = null;
let serverModule = null;
let dbModule = null;
let activeBundle = null;
let pendingDeltaPlan = null;
let deltaReadyToRestart = false;
let isQuitting = false;
let shownTrayHint = false;
let lanToggleLock = false;

function getPaths() {
  const appRoot = app.getAppPath();
  const userDataDir = app.getPath('userData');
  const dataDir = app.isPackaged ? path.join(userDataDir, 'data') : path.join(appRoot, 'data');
  const backupsDir = app.isPackaged ? path.join(userDataDir, 'backups') : path.join(appRoot, 'backups');
  const envFile = app.isPackaged ? path.join(userDataDir, '.env') : path.join(appRoot, '.env');
  const settingsFile = path.join(userDataDir, 'desktop-settings.json');
  const iconPng = path.join(appRoot, 'build', 'icon.png');
  const trayPng = path.join(appRoot, 'build', 'tray.png');
  return { appRoot, userDataDir, dataDir, backupsDir, envFile, settingsFile, iconPng, trayPng };
}

function generateInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const part = (n) => Array.from(crypto.randomBytes(n), (b) => chars[b % chars.length]).join('');
  return `GV-KHTN-${part(4)}-${part(4)}`;
}

function ensureUserEnvFile(envFile) {
  if (fs.existsSync(envFile)) return;
  fs.mkdirSync(path.dirname(envFile), { recursive: true });
  const invite = generateInviteCode();
  const content = [
    '# KhoaHoc3D THCS Desktop - Cau hinh may chu rieng',
    'PORT=3800',
    'SESSION_DAYS=14',
    `TEACHER_INVITE_CODE=${invite}`,
    '# Dan khoa OpenRouter de bat Gia su AI truc tuyen (de trong = che do offline)',
    'OPENROUTER_API_KEY=',
    'OPENROUTER_MODEL=deepseek/deepseek-chat-v3-0324',
    ''
  ].join('\n');
  fs.writeFileSync(envFile, content, 'utf8');
}

function loadSettings(settingsFile) {
  try {
    if (fs.existsSync(settingsFile)) {
      const parsed = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
      return {
        lanEnabled: typeof parsed.lanEnabled === 'boolean' ? parsed.lanEnabled : true,
        updateUrl: typeof parsed.updateUrl === 'string' && parsed.updateUrl.trim() ? parsed.updateUrl.trim() : DEFAULT_DELTA_URL
      };
    }
  } catch {
    // ignore corrupted settings
  }
  return { lanEnabled: true, updateUrl: DEFAULT_DELTA_URL };
}

function saveSettings(settingsFile, settings) {
  try {
    fs.mkdirSync(path.dirname(settingsFile), { recursive: true });
    fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2), 'utf8');
  } catch {
    // ignore write failure
  }
}

let desktopSettings = { lanEnabled: true, updateUrl: DEFAULT_DELTA_URL };

function buildStatusPayload() {
  const paths = getPaths();
  return {
    running: Boolean(activeServer),
    port: activeServer?.port ?? 3800,
    lanEnabled: Boolean(activeServer?.lanEnabled),
    localUrl: activeServer?.localUrl ?? 'http://127.0.0.1:3800',
    lanUrls: activeServer?.lanUrls ?? [],
    dataDir: activeServer?.dataDir ?? paths.dataDir,
    envFile: paths.envFile,
    teacherInviteCode: activeServer?.teacherInviteCode ?? '',
    appVersion: app.getVersion(),
    contentVersion: activeBundle?.contentVersion ?? app.getVersion(),
    isPatched: Boolean(activeBundle?.isPatched),
    isPackaged: app.isPackaged
  };
}

function buildUpdateStatePayload() {
  const cap = isShellUpdaterSupported();
  const status = buildStatusPayload();
  const primaryLan = status.lanUrls[0] || status.localUrl;
  return {
    shellVersion: app.getVersion(),
    contentVersion: activeBundle?.contentVersion ?? app.getVersion(),
    isPatched: Boolean(activeBundle?.isPatched),
    isPortable: cap.isPortable,
    isPackaged: app.isPackaged,
    shellUpdaterSupported: cap.supported,
    shellUpdaterReason: cap.reason || '',
    updateUrl: desktopSettings.updateUrl || DEFAULT_DELTA_URL,
    defaultUpdateUrl: DEFAULT_DELTA_URL,
    localServerUpdateUrl: `${primaryLan}/updates`,
    deltaReadyToRestart
  };
}

function broadcastStatus() {
  const payload = buildStatusPayload();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('desktop:status-changed', payload);
  }
  refreshTrayMenu();
  refreshAppMenu();
}

function sendUpdateProgress(progress) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('updater:progress', progress);
  }
}

function openUpdatesModalInRenderer() {
  showMainWindow();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('desktop:open-updates');
  }
}

function isSafeExternalUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function hideToTray() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.hide();
  if (tray && !shownTrayHint && process.platform === 'win32') {
    shownTrayHint = true;
    const status = buildStatusPayload();
    const detail = status.lanEnabled && status.lanUrls[0]
      ? `Máy chủ lớp học LAN vẫn hoạt động tại ${status.lanUrls[0]}. Nhấp biểu tượng ở khay hệ thống để mở lại hoặc thoát.`
      : 'Ứng dụng đã thu nhỏ xuống khay hệ thống. Nhấp vào biểu tượng để mở lại.';
    tray.displayBalloon({
      title: 'KhoaHoc3D THCS đang chạy nền',
      content: detail
    });
  }
}

async function switchLanMode(enabled) {
  if (lanToggleLock || !serverModule) return buildStatusPayload();
  lanToggleLock = true;
  try {
    const paths = getPaths();
    const targetEnabled = Boolean(enabled);
    const keepPort = activeServer?.port ?? Number(process.env.PORT || 3800);

    if (activeServer && activeServer.lanEnabled === targetEnabled) {
      return buildStatusPayload();
    }

    if (activeServer) {
      await activeServer.stop();
      activeServer = null;
    }

    activeServer = await serverModule.startAppServer({
      host: targetEnabled ? '0.0.0.0' : '127.0.0.1',
      port: keepPort,
      autoPort: true,
      desktop: true,
      quiet: true
    });

    desktopSettings.lanEnabled = activeServer.lanEnabled;
    saveSettings(paths.settingsFile, desktopSettings);

    if (mainWindow && !mainWindow.isDestroyed()) {
      const current = mainWindow.webContents.getURL();
      if (current && !current.startsWith(activeServer.localUrl)) {
        await mainWindow.loadURL(activeServer.localUrl);
      }
    }

    broadcastStatus();
    return buildStatusPayload();
  } finally {
    lanToggleLock = false;
  }
}

function runBackupNow() {
  if (!dbModule) return { ok: false, error: 'CSDL chưa sẵn sàng.' };
  try {
    const { backupsDir } = getPaths();
    const res = dbModule.backupDatabase(backupsDir);
    return { ok: true, ...res };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

function refreshTrayMenu() {
  if (!tray) return;
  const status = buildStatusPayload();
  const primaryLan = status.lanUrls[0] || '';
  tray.setToolTip(
    status.lanEnabled && primaryLan
      ? `KhoaHoc3D THCS v${status.contentVersion} — LAN: ${primaryLan}`
      : `KhoaHoc3D THCS v${status.contentVersion} — Offline (${status.localUrl})`
  );

  const menu = Menu.buildFromTemplate([
    { label: 'Mở KhoaHoc3D THCS', click: () => showMainWindow() },
    {
      label: status.lanEnabled
        ? `Chế độ LAN: ĐANG BẬT (${primaryLan || `cổng ${status.port}`})`
        : 'Chế độ LAN: Đang tắt (chỉ máy này)',
      enabled: false
    },
    { type: 'separator' },
    {
      label: 'Chia sẻ mạng LAN cho lớp học (Wi-Fi)',
      type: 'checkbox',
      checked: status.lanEnabled,
      click: (item) => {
        void switchLanMode(item.checked);
      }
    },
    ...(primaryLan
      ? [
          {
            label: `Sao chép link LAN (${primaryLan})`,
            click: () => clipboard.writeText(primaryLan)
          }
        ]
      : []),
    { type: 'separator' },
    {
      label: 'Kiểm tra cập nhật (Delta / .exe)...',
      click: () => openUpdatesModalInRenderer()
    },
    {
      label: 'Sao lưu CSDL SQLite ngay',
      click: () => {
        const res = runBackupNow();
        if (res.ok) {
          void shell.openPath(res.targetDir);
          if (process.platform === 'win32') {
            tray?.displayBalloon({
              title: 'Sao lưu SQLite thành công',
              content: `Đã lưu khoahoc3d.db (${res.sizeKb} KB) và ${res.copiedUploads} ảnh 3D.`
            });
          }
        } else {
          dialog.showErrorBox('Sao lưu thất bại', res.error || 'Không thể sao lưu CSDL.');
        }
      }
    },
    {
      label: 'Mở thư mục dữ liệu (SQLite)',
      click: () => void shell.openPath(status.dataDir)
    },
    {
      label: 'Mở file cấu hình (.env)',
      click: () => void shell.openPath(status.envFile)
    },
    { type: 'separator' },
    {
      label: 'Thoát hoàn toàn',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);
  tray.setContextMenu(menu);
}

function refreshAppMenu() {
  const status = buildStatusPayload();
  const primaryLan = status.lanUrls[0] || '';
  const template = [
    {
      label: 'Tệp',
      submenu: [
        {
          label: 'Sao lưu CSDL SQLite ngay',
          accelerator: 'CmdOrCtrl+B',
          click: () => {
            const res = runBackupNow();
            if (res.ok) {
              void shell.openPath(res.targetDir);
              dialog.showMessageBox(mainWindow, {
                type: 'info',
                title: 'Sao lưu thành công',
                message: `Đã tạo bản sao lưu nhất quán tại:\n${res.targetDir}`,
                detail: `File khoahoc3d.db: ${res.sizeKb} KB • Ảnh 3D học sinh: ${res.copiedUploads} tệp`
              });
            } else {
              dialog.showErrorBox('Sao lưu thất bại', res.error || 'Không thể sao lưu CSDL.');
            }
          }
        },
        {
          label: 'Mở thư mục dữ liệu (SQLite)',
          click: () => void shell.openPath(status.dataDir)
        },
        {
          label: 'Mở file cấu hình (.env)',
          click: () => void shell.openPath(status.envFile)
        },
        { type: 'separator' },
        {
          label: 'Thu nhỏ xuống khay hệ thống (System Tray)',
          click: () => hideToTray()
        },
        {
          label: 'Thoát hoàn toàn',
          accelerator: 'CmdOrCtrl+Q',
          click: () => {
            isQuitting = true;
            app.quit();
          }
        }
      ]
    },
    {
      label: 'Lớp học LAN',
      submenu: [
        {
          label: 'Chia sẻ mạng LAN cho lớp học (Wi-Fi)',
          type: 'checkbox',
          checked: status.lanEnabled,
          click: (item) => {
            void switchLanMode(item.checked);
          }
        },
        {
          label: primaryLan ? `Sao chép link LAN: ${primaryLan}` : 'Chưa bật LAN hoặc chưa có IP Wi-Fi',
          enabled: Boolean(primaryLan),
          click: () => {
            if (primaryLan) clipboard.writeText(primaryLan);
          }
        }
      ]
    },
    {
      label: 'Hiển thị',
      submenu: [
        { role: 'reload', label: 'Tải lại trang' },
        { role: 'forceReload', label: 'Tải lại bắt buộc' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Kích thước mặc định (100%)' },
        { role: 'zoomIn', label: 'Phóng to' },
        { role: 'zoomOut', label: 'Thu nhỏ' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Toàn màn hình' },
        { role: 'toggleDevTools', label: 'Công cụ nhà phát triển (DevTools)' }
      ]
    },
    {
      label: 'Trợ giúp',
      submenu: [
        {
          label: 'Kiểm tra cập nhật (Delta / .exe)...',
          click: () => openUpdatesModalInRenderer()
        },
        { type: 'separator' },
        {
          label: 'Giới thiệu KhoaHoc3D THCS Desktop',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'KhoaHoc3D THCS Desktop',
              message: `KhoaHoc3D THCS Desktop — Nội dung v${status.contentVersion} (Vỏ .exe v${status.appVersion})`,
              detail: [
                'Phòng thí nghiệm Khoa học tự nhiên 3D lớp 6–9 (Vật lí · Hóa học · Sinh học).',
                `Bản vá Delta: ${status.isPatched ? 'Đang hoạt động' : 'Bản gốc theo bộ cài'}`,
                `Địa chỉ nội bộ: ${status.localUrl}`,
                `Chế độ LAN: ${status.lanEnabled ? status.lanUrls.join(', ') || 'Đang bật' : 'Đang tắt'}`,
                `Thư mục CSDL SQLite: ${status.dataDir}`
              ].join('\n')
            });
          }
        }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createTray() {
  const { trayPng, iconPng } = getPaths();
  const iconPath = fs.existsSync(trayPng) ? trayPng : iconPng;
  let image = fs.existsSync(iconPath) ? nativeImage.createFromPath(iconPath) : nativeImage.createEmpty();
  if (!image.isEmpty() && process.platform === 'win32') {
    image = image.resize({ width: 16, height: 16 });
  }
  tray = new Tray(image);
  tray.on('click', () => showMainWindow());
  tray.on('double-click', () => showMainWindow());
  refreshTrayMenu();
}

function createMainWindow(startUrl) {
  const { iconPng, userDataDir } = getPaths();
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: 'KhoaHoc3D THCS — Phòng thí nghiệm 3D',
    backgroundColor: '#0b1220',
    icon: fs.existsSync(iconPng) ? iconPng : undefined,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.webContents.once('did-finish-load', () => {
    markBootHealthy(userDataDir);

    // Silent background Delta check 4s after launch (non-intrusive banner only if an update exists)
    if (process.env.KH3D_SMOKE_TEST !== '1') {
      setTimeout(() => {
        if (!mainWindow || mainWindow.isDestroyed() || !activeBundle) return;
        checkDeltaUpdate({
          updateBaseUrl: desktopSettings.updateUrl || DEFAULT_DELTA_URL,
          currentContentVersion: activeBundle.contentVersion ?? app.getVersion(),
          shellVersion: app.getVersion(),
          activeDistDir: activeBundle.distDir,
          activeServerDir: activeBundle.serverDir,
          userDataDir
        })
          .then((plan) => {
            if (!plan.hasUpdate || !mainWindow || mainWindow.isDestroyed()) return;
            if (!plan.requiresShellUpdate) pendingDeltaPlan = plan;
            mainWindow.webContents.send('updater:available', {
              latestContentVersion: plan.latestContentVersion,
              requiresShellUpdate: Boolean(plan.requiresShellUpdate),
              minShellVersion: plan.minShellVersion || '1.0.0',
              changedFiles: plan.changedFiles ?? 0,
              totalFiles: plan.totalFiles ?? 0,
              downloadBytes: plan.downloadBytes ?? 0,
              savedPercent: plan.savedPercent ?? 0,
              notes: plan.notes || ''
            });
          })
          .catch(() => {
            // Stay silent when offline (classroom LAN without Internet)
          });
      }, 4000);
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    const allowedPrefix = activeServer?.localUrl || startUrl;
    if (!url.startsWith(allowedPrefix)) {
      event.preventDefault();
      if (isSafeExternalUrl(url)) {
        void shell.openExternal(url);
      }
    }
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting && desktopSettings.lanEnabled) {
      event.preventDefault();
      hideToTray();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  void mainWindow.loadURL(startUrl);
}

function registerIpcHandlers() {
  ipcMain.handle('desktop:get-status', () => buildStatusPayload());
  ipcMain.handle('desktop:set-lan', (_event, enabled) => switchLanMode(Boolean(enabled)));
  ipcMain.handle('desktop:backup-now', () => runBackupNow());
  ipcMain.handle('desktop:open-data-folder', async () => {
    await shell.openPath(buildStatusPayload().dataDir);
  });
  ipcMain.handle('desktop:open-env-file', async () => {
    const { envFile } = getPaths();
    ensureUserEnvFile(envFile);
    await shell.openPath(envFile);
  });
  ipcMain.handle('desktop:minimize-to-tray', () => {
    hideToTray();
  });
  ipcMain.handle('desktop:copy-text', (_event, text) => {
    clipboard.writeText(String(text ?? ''));
  });
  ipcMain.handle('desktop:open-external', async (_event, url) => {
    if (isSafeExternalUrl(url)) {
      await shell.openExternal(url);
    }
  });

  // Dual-tier Updater IPC handlers
  ipcMain.handle('updater:get-state', () => buildUpdateStatePayload());

  ipcMain.handle('updater:set-url', (_event, rawUrl) => {
    const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
    const nextUrl = trimmed || DEFAULT_DELTA_URL;
    const parsed = new URL(nextUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('URL cập nhật phải bắt đầu bằng https:// hoặc http://');
    }
    const { settingsFile } = getPaths();
    desktopSettings.updateUrl = nextUrl;
    saveSettings(settingsFile, desktopSettings);
    return buildUpdateStatePayload();
  });

  ipcMain.handle('updater:check', async () => {
    const { userDataDir } = getPaths();
    pendingDeltaPlan = null;
    const result = {
      checkedAt: new Date().toISOString(),
      delta: null,
      deltaError: null,
      shell: null,
      shellError: null
    };

    try {
      const plan = await checkDeltaUpdate({
        updateBaseUrl: desktopSettings.updateUrl || DEFAULT_DELTA_URL,
        currentContentVersion: activeBundle?.contentVersion ?? app.getVersion(),
        shellVersion: app.getVersion(),
        activeDistDir: activeBundle.distDir,
        activeServerDir: activeBundle.serverDir,
        userDataDir
      });
      if (plan.hasUpdate && !plan.requiresShellUpdate) {
        pendingDeltaPlan = plan;
      }
      // Strip raw signedManifest blob before sending lightweight summary to renderer
      const { signedManifest: _omit, ...publicPlan } = plan;
      result.delta = publicPlan;
    } catch (err) {
      result.deltaError = err instanceof Error ? err.message : String(err);
    }

    try {
      result.shell = await checkShellUpdate({ customGenericUrl: desktopSettings.updateUrl });
    } catch (err) {
      result.shellError = err instanceof Error ? err.message : String(err);
    }

    return result;
  });

  ipcMain.handle('updater:apply-delta', async () => {
    if (!pendingDeltaPlan) {
      throw new Error('Chưa có bản cập nhật Delta nào sẵn sàng. Hãy bấm "Kiểm tra cập nhật" trước.');
    }
    const { userDataDir } = getPaths();
    const res = await applyDeltaUpdate({
      plan: pendingDeltaPlan,
      userDataDir,
      activeDistDir: activeBundle.distDir,
      activeServerDir: activeBundle.serverDir,
      onProgress: sendUpdateProgress
    });
    deltaReadyToRestart = true;
    return res;
  });

  ipcMain.handle('updater:download-shell', async () => {
    return await downloadShellUpdate(sendUpdateProgress);
  });

  ipcMain.handle('updater:install-restart', async (_event, mode) => {
    isQuitting = true;
    if (activeServer) {
      try {
        await activeServer.stop();
      } catch {
        // ignore
      }
      activeServer = null;
    }
    try {
      dbModule?.closeDatabase();
    } catch {
      // ignore
    }

    if (mode === 'shell') {
      installShellUpdateNow();
      return;
    }
    app.relaunch();
    app.exit(0);
  });

  ipcMain.handle('updater:rollback-delta', async () => {
    const { userDataDir } = getPaths();
    rollbackPatch(userDataDir);
    isQuitting = true;
    if (activeServer) {
      try {
        await activeServer.stop();
      } catch {
        // ignore
      }
      activeServer = null;
    }
    try {
      dbModule?.closeDatabase();
    } catch {
      // ignore
    }
    app.relaunch();
    app.exit(0);
  });
}

async function bootServerFromBundle(bundle, paths) {
  process.env.DATA_DIR = paths.dataDir;
  process.env.DIST_DIR = bundle.distDir;
  const envList = [paths.envFile];
  if (process.env.PORTABLE_EXECUTABLE_DIR) {
    envList.unshift(path.join(process.env.PORTABLE_EXECUTABLE_DIR, '.env'));
  }
  process.env.KHOAHOC_ENV_PATHS = envList.join(path.delimiter);

  const serverEntry = pathToFileURL(path.join(bundle.serverDir, 'index.mjs')).href;
  const dbEntry = pathToFileURL(path.join(bundle.serverDir, 'db.mjs')).href;
  serverModule = await import(serverEntry);
  dbModule = await import(dbEntry);

  activeServer = await serverModule.startAppServer({
    host: desktopSettings.lanEnabled ? '0.0.0.0' : '127.0.0.1',
    port: Number(process.env.PORT || 3800),
    autoPort: true,
    desktop: true,
    quiet: true
  });
}

app.on('second-instance', () => {
  showMainWindow();
});

app.on('before-quit', async (event) => {
  if (!activeServer && !dbModule) return;
  if (!isQuitting) {
    isQuitting = true;
  }
  if (activeServer) {
    event.preventDefault();
    const srv = activeServer;
    activeServer = null;
    try {
      await srv.stop();
    } catch {
      // ignore
    }
    try {
      dbModule?.closeDatabase();
    } catch {
      // ignore
    }
    app.quit();
  } else {
    try {
      dbModule?.closeDatabase();
    } catch {
      // ignore
    }
  }
});

app.on('window-all-closed', () => {
  if (!desktopSettings.lanEnabled && process.platform !== 'darwin') {
    isQuitting = true;
    app.quit();
  }
});

app.whenReady().then(async () => {
  try {
    const paths = getPaths();
    desktopSettings = loadSettings(paths.settingsFile);
    ensureUserEnvFile(paths.envFile);

    activeBundle = resolveActiveBundle({
      appRoot: paths.appRoot,
      userDataDir: paths.userDataDir,
      shellVersion: app.getVersion()
    });

    try {
      await bootServerFromBundle(activeBundle, paths);
    } catch (bootErr) {
      if (activeBundle.isPatched) {
        // Automatic rollback to built-in app.asar if a patched bundle fails to start
        rollbackPatch(paths.userDataDir);
        activeBundle = {
          isPatched: false,
          contentVersion: app.getVersion(),
          distDir: path.join(paths.appRoot, 'dist'),
          serverDir: path.join(paths.appRoot, 'server'),
          releaseDir: null
        };
        await bootServerFromBundle(activeBundle, paths);
      } else {
        throw bootErr;
      }
    }

    registerIpcHandlers();
    createTray();
    refreshAppMenu();
    createMainWindow(activeServer.localUrl);

    if (process.env.KH3D_SMOKE_TEST === '1') {
      mainWindow.webContents.once('did-finish-load', async () => {
        try {
          const title = await mainWindow.webContents.executeJavaScript('document.title');
          const hasBridge = await mainWindow.webContents.executeJavaScript(
            'Boolean(window.khoahocDesktop && typeof window.khoahocDesktop.checkForUpdates === "function")'
          );
          const rootLen = await mainWindow.webContents.executeJavaScript('(document.getElementById("root")?.innerText || "").length');
          const result = {
            ok: true,
            title,
            hasBridge,
            rootLen,
            status: buildStatusPayload(),
            updateState: buildUpdateStatePayload()
          };
          const outFile = process.env.KH3D_SMOKE_OUT;
          if (outFile) fs.writeFileSync(outFile, JSON.stringify(result, null, 2), 'utf8');
        } finally {
          isQuitting = true;
          setTimeout(() => app.quit(), 250);
        }
      });
    }
  } catch (err) {
    dialog.showErrorBox(
      'Không thể khởi động KhoaHoc3D THCS Desktop',
      err instanceof Error ? `${err.message}\n\n${err.stack || ''}` : String(err)
    );
    isQuitting = true;
    app.quit();
  }
});
