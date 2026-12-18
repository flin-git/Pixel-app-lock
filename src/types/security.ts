export type NavSection = 'overview' | 'apps' | 'shield' | 'logs' | 'settings';

export type PixelPaletteId = 'hazel' | 'bay' | 'iris' | 'clay';

export type ThemeMode = 'light' | 'dark' | 'system';

export type AuthMethod = 'pin' | 'pattern' | 'biometric';

export type StrictnessMode = 'standard' | 'strict' | 'dual';

export type RelockDelay = 'immediate' | 'screen_off' | '1m' | '5m' | '30m';

export type AppCategory = 'system' | 'finance' | 'social' | 'media' | 'productivity';

export type DisguiseId = 'default' | 'calculator' | 'notes' | 'compass' | 'weather';

export interface ProtectedApp {
  id: string;
  name: string;
  packageName: string;
  category: AppCategory;
  locked: boolean;
  isPixelExclusive?: boolean;
  isCriticalSystem?: boolean;
  iconKey: string;
  accentColor: string;
  relockDelay: RelockDelay;
  hideNotifications: boolean;
  fakeCrashCover: boolean;
  hideFromRecents: boolean;
  strictMode: StrictnessMode;
  scheduleOnly?: boolean;
  unlockCount: number;
  lastUnlockedAt?: string;
}

export interface AntiTamperConfig {
  deviceAdminLock: boolean;
  uninstallProtection: boolean;
  forceStopBlock: boolean;
  settingsAppGuard: boolean;
  developerOptionsBlock: boolean;
  safeModeShield: boolean;
  powerMenuLock: boolean;
  quickSettingsLock: boolean;
  adbProtection: boolean;
  packageInstallerBlock: boolean;
  factoryResetProtection: boolean;
  coolingOffHours: number;
  pendingDisableUntil: number | null;
}

export interface PrivacyConfig {
  biometricEnabled: boolean;
  faceUnlockEnabled: boolean;
  scrambledKeypad: boolean;
  invisiblePattern: boolean;
  hidePinFeedback: boolean;
  preventScreenshots: boolean;
  rotationLockOnPrompt: boolean;
  autoLockScreenOff: boolean;
  intruderSelfieEnabled: boolean;
  intruderThreshold: number;
  maxFailedBeforeLockout: number;
  soundAlarmOnTamper: boolean;
  fakeCrashGlobal: boolean;
  disguise: DisguiseId;
  activeAuthMethod: AuthMethod;
  pinLength: 4 | 6 | 8;
}

export interface TrustedWifi {
  id: string;
  ssid: string;
  addedAt: string;
  relaxRelock: boolean;
  enabled: boolean;
}

export interface TrustedBluetooth {
  id: string;
  name: string;
  deviceClass: string;
  addedAt: string;
  enabled: boolean;
}

export interface LockSchedule {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
  days: string[];
  mode: 'strict' | 'lock_all' | 'relaxed';
  enabled: boolean;
}

export type SecurityEventType =
  | 'failed_pin'
  | 'failed_pattern'
  | 'intruder_captured'
  | 'uninstall_blocked'
  | 'force_stop_blocked'
  | 'safe_mode_blocked'
  | 'adb_blocked'
  | 'power_menu_blocked'
  | 'settings_blocked'
  | 'unlocked'
  | 'decoy_triggered'
  | 'policy_changed'
  | 'lockout_started';

export interface SecurityEvent {
  id: string;
  type: SecurityEventType;
  title: string;
  detail: string;
  appName?: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'critical';
  attempts?: number;
  snapshotDataUrl?: string;
  simulated?: boolean;
}

export interface EncryptedVaultItem {
  id: string;
  title: string;
  category: 'note' | 'code' | 'document';
  createdAt: string;
  updatedAt: string;
  iv: string;
  ciphertext: string;
}

export interface CredentialStore {
  pinHash: string;
  pinSalt: string;
  pinLength: 4 | 6 | 8;
  isDefaultPin: boolean;
  decoyPinHash: string | null;
  decoyPinSalt: string | null;
  patternHash: string;
  patternSalt: string;
  patternSize: 3 | 4;
  recoveryHash: string;
  recoverySalt: string;
  recoveryBackedUp: boolean;
  lastUpdatedAt: string;
}

export interface PixelLockState {
  deviceModel: string;
  androidVersion: string;
  titanStatus: string;
  credentials: CredentialStore;
  apps: ProtectedApp[];
  antiTamper: AntiTamperConfig;
  privacy: PrivacyConfig;
  trustedWifi: TrustedWifi[];
  trustedBluetooth: TrustedBluetooth[];
  schedules: LockSchedule[];
  events: SecurityEvent[];
  vaultItems: EncryptedVaultItem[];
  palette: PixelPaletteId;
  themeMode: ThemeMode;
  failedStreak: number;
  lockoutUntil: number | null;
  consoleLocked: boolean;
  decoySessionActive: boolean;
}

export interface LockPromptRequest {
  app?: ProtectedApp;
  reason: 'test' | 'console_unlock' | 'tamper_override' | 'disable_protection' | 'clear_logs' | 'vault_access' | 'verify_pin';
  title: string;
  subtitle: string;
  allowFakeCrash?: boolean;
  requireRecovery?: boolean;
  onSuccess?: (isDecoy?: boolean) => void;
}
