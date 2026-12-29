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
}

declare global {
  interface Window {
    khoahocDesktop?: KhoaHocDesktopBridge;
  }
}
