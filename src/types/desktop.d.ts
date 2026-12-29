export interface DesktopServerStatus {
  running: boolean;
  port: number;
  lanEnabled: boolean;
  localUrl: string;
  lanUrls: string[];
  dataDir: string;
  envFile: string;
  teacherInviteCode: string;
  appVersion: string;
  contentVersion: string;
  isPatched: boolean;
  isPackaged: boolean;
}

export interface DesktopBackupResult {
  ok: boolean;
  targetDir?: string;
  targetDbPath?: string;
  sizeKb?: number;
  copiedUploads?: number;
  error?: string;
}

export interface DesktopUpdateState {
  shellVersion: string;
  contentVersion: string;
  isPatched: boolean;
  isPortable: boolean;
  isPackaged: boolean;
  shellUpdaterSupported: boolean;
  shellUpdaterReason: string;
  updateUrl: string;
  defaultUpdateUrl: string;
  localServerUpdateUrl: string;
  deltaReadyToRestart: boolean;
}

export interface DesktopDeltaPlanSummary {
  hasUpdate: boolean;
  upToDate: boolean;
  requiresShellUpdate: boolean;
  currentContentVersion: string;
  latestContentVersion: string;
  minShellVersion?: string;
  publishedAt?: string;
  notes?: string;
  totalFiles?: number;
  reusedFiles?: number;
  changedFiles?: number;
  missingBlobsCount?: number;
  downloadBytes?: number;
  totalBytes?: number;
  savedPercent?: number;
}

export interface DesktopShellCheckSummary {
  supported: boolean;
  isPortable: boolean;
  hasUpdate: boolean;
  latestVersion?: string;
  releaseDate?: string;
  releaseNotes?: string;
  reason?: string;
}

export interface DesktopUpdateCheckResult {
  checkedAt: string;
  delta: DesktopDeltaPlanSummary | null;
  deltaError: string | null;
  shell: DesktopShellCheckSummary | null;
  shellError: string | null;
}

export interface DesktopUpdateProgress {
  tier: 'delta' | 'shell';
  phase: 'downloading' | 'applying' | 'ready';
  percent: number;
  doneBlobs?: number;
  totalBlobs?: number;
  downloadedBytes: number;
  totalDownloadBytes: number;
  bytesPerSecond?: number;
}

export interface DesktopDeltaApplyResult {
  ok: boolean;
  contentVersion: string;
  downloadedBytes: number;
  changedFiles: number;
  reusedFiles: number;
  totalFiles: number;
  savedPercent: number;
}

export interface DesktopAvailableUpdate {
  latestContentVersion: string;
  requiresShellUpdate: boolean;
  minShellVersion: string;
  changedFiles: number;
  totalFiles: number;
  downloadBytes: number;
  savedPercent: number;
  notes: string;
}

export interface KhoaHocDesktopBridge {
  isDesktop: boolean;
  getServerStatus: () => Promise<DesktopServerStatus>;
  setLanEnabled: (enabled: boolean) => Promise<DesktopServerStatus>;
  backupNow: () => Promise<DesktopBackupResult>;
  openDataFolder: () => Promise<void>;
  openEnvFile: () => Promise<void>;
  minimizeToTray: () => Promise<void>;
  copyText: (text: string) => Promise<void>;
  openExternal: (url: string) => Promise<void>;
  onStatusChanged: (callback: (status: DesktopServerStatus) => void) => () => void;

  getUpdateState: () => Promise<DesktopUpdateState>;
  setUpdateUrl: (url: string) => Promise<DesktopUpdateState>;
  checkForUpdates: () => Promise<DesktopUpdateCheckResult>;
  applyDeltaUpdate: () => Promise<DesktopDeltaApplyResult>;
  downloadShellUpdate: () => Promise<{ ok: boolean; ready: boolean }>;
  installAndRestart: (mode: 'delta' | 'shell') => Promise<void>;
  rollbackDeltaPatch: () => Promise<void>;
  onUpdateProgress: (callback: (progress: DesktopUpdateProgress) => void) => () => void;
  onOpenUpdatesPanel: (callback: () => void) => () => void;
  onUpdateAvailable: (callback: (info: DesktopAvailableUpdate) => void) => () => void;
}

declare global {
  interface Window {
    khoahocDesktop?: KhoaHocDesktopBridge;
  }
}
