import type {
  AntiTamperConfig,
  DisguiseId,
  LockSchedule,
  PrivacyConfig,
  ProtectedApp,
  SecurityEvent,
  TrustedBluetooth,
  TrustedWifi,
} from '../types/security';

export const PIXEL_MODELS = [
  'Pixel 10 Pro XL',
  'Pixel 10 Pro',
  'Pixel 10',
  'Pixel 9 Pro XL',
  'Pixel 9 Pro Fold',
  'Pixel 9 Pro',
  'Pixel 9',
  'Pixel 8a',
  'Pixel 8 Pro',
];

export const DISGUISE_OPTIONS: Array<{
  id: DisguiseId;
  appLabel: string;
  subtitle: string;
  description: string;
}> = [
  {
    id: 'default',
    appLabel: 'Pixel App Lock',
    subtitle: 'Standard vault icon',
    description: 'Displays the standard Pixel App Lock name and shield icon.',
  },
  {
    id: 'calculator',
    appLabel: 'Calculator',
    subtitle: 'Utility disguise',
    description: 'Masks the launcher entry as a stock Pixel Calculator app.',
  },
  {
    id: 'notes',
    appLabel: 'Quick Notes',
    subtitle: 'Productivity disguise',
    description: 'Presents the vault as a simple scratchpad utility.',
  },
  {
    id: 'compass',
    appLabel: 'Compass',
    subtitle: 'Tool disguise',
    description: 'Shows a minimal navigation compass title in the app drawer.',
  },
  {
    id: 'weather',
    appLabel: 'At a Glance',
    subtitle: 'Ambient disguise',
    description: 'Blends into Pixel system utilities as a weather helper.',
  },
];

export const INITIAL_APPS: ProtectedApp[] = [
  {
    id: 'settings',
    name: 'Settings',
    packageName: 'com.android.settings',
    category: 'system',
    locked: true,
    isCriticalSystem: true,
    iconKey: 'settings',
    accentColor: '#4E6268',
    relockDelay: 'immediate',
    hideNotifications: true,
    fakeCrashCover: false,
    hideFromRecents: true,
    strictMode: 'dual',
    unlockCount: 14,
    lastUnlockedAt: 'Today, 08:42',
  },
  {
    id: 'play_store',
    name: 'Play Store',
    packageName: 'com.android.vending',
    category: 'system',
    locked: true,
    isCriticalSystem: true,
    iconKey: 'store',
    accentColor: '#2E6A50',
    relockDelay: 'immediate',
    hideNotifications: true,
    fakeCrashCover: false,
    hideFromRecents: true,
    strictMode: 'strict',
    unlockCount: 6,
    lastUnlockedAt: 'Yesterday, 21:15',
  },
  {
    id: 'wallet',
    name: 'Google Wallet',
    packageName: 'com.google.android.apps.walletnfcrel',
    category: 'finance',
    locked: true,
    isPixelExclusive: true,
    iconKey: 'wallet',
    accentColor: '#1E5F94',
    relockDelay: 'immediate',
    hideNotifications: true,
    fakeCrashCover: false,
    hideFromRecents: true,
    strictMode: 'dual',
    unlockCount: 19,
    lastUnlockedAt: 'Today, 08:11',
  },
  {
    id: 'banking',
    name: 'Private Banking',
    packageName: 'com.pixel.vault.bank',
    category: 'finance',
    locked: true,
    iconKey: 'bank',
    accentColor: '#27594B',
    relockDelay: 'immediate',
    hideNotifications: true,
    fakeCrashCover: true,
    hideFromRecents: true,
    strictMode: 'dual',
    unlockCount: 8,
    lastUnlockedAt: 'Yesterday, 17:40',
  },
  {
    id: 'photos',
    name: 'Google Photos',
    packageName: 'com.google.android.apps.photos',
    category: 'media',
    locked: true,
    isPixelExclusive: true,
    iconKey: 'photos',
    accentColor: '#7A5934',
    relockDelay: 'screen_off',
    hideNotifications: true,
    fakeCrashCover: false,
    hideFromRecents: true,
    strictMode: 'standard',
    unlockCount: 22,
    lastUnlockedAt: 'Today, 07:55',
  },
  {
    id: 'authenticator',
    name: 'Authenticator',
    packageName: 'com.google.android.apps.authenticator2',
    category: 'system',
    locked: true,
    iconKey: 'key',
    accentColor: '#4B5587',
    relockDelay: 'immediate',
    hideNotifications: true,
    fakeCrashCover: false,
    hideFromRecents: true,
    strictMode: 'dual',
    unlockCount: 11,
    lastUnlockedAt: 'Today, 08:30',
  },
  {
    id: 'messages',
    name: 'Messages',
    packageName: 'com.google.android.apps.messaging',
    category: 'social',
    locked: true,
    isPixelExclusive: true,
    iconKey: 'messages',
    accentColor: '#2A6388',
    relockDelay: '1m',
    hideNotifications: true,
    fakeCrashCover: false,
    hideFromRecents: true,
    strictMode: 'standard',
    unlockCount: 31,
    lastUnlockedAt: 'Today, 09:02',
  },
  {
    id: 'signal',
    name: 'Signal',
    packageName: 'org.thoughtcrime.securesms',
    category: 'social',
    locked: true,
    iconKey: 'shield',
    accentColor: '#365685',
    relockDelay: 'immediate',
    hideNotifications: true,
    fakeCrashCover: true,
    hideFromRecents: true,
    strictMode: 'strict',
    unlockCount: 17,
    lastUnlockedAt: 'Today, 08:50',
  },
  {
    id: 'gmail',
    name: 'Gmail',
    packageName: 'com.google.android.gm',
    category: 'productivity',
    locked: true,
    iconKey: 'mail',
    accentColor: '#864C54',
    relockDelay: 'screen_off',
    hideNotifications: true,
    fakeCrashCover: false,
    hideFromRecents: true,
    strictMode: 'standard',
    unlockCount: 25,
    lastUnlockedAt: 'Today, 08:58',
  },
  {
    id: 'drive',
    name: 'Google Drive',
    packageName: 'com.google.android.apps.docs',
    category: 'productivity',
    locked: false,
    iconKey: 'drive',
    accentColor: '#4E6B53',
    relockDelay: '5m',
    hideNotifications: false,
    fakeCrashCover: false,
    hideFromRecents: false,
    strictMode: 'standard',
    unlockCount: 4,
    lastUnlockedAt: '2 days ago',
  },
  {
    id: 'files',
    name: 'Files by Google',
    packageName: 'com.google.android.apps.nbu.files',
    category: 'productivity',
    locked: true,
    isPixelExclusive: true,
    iconKey: 'files',
    accentColor: '#33617A',
    relockDelay: 'immediate',
    hideNotifications: true,
    fakeCrashCover: false,
    hideFromRecents: true,
    strictMode: 'standard',
    unlockCount: 9,
    lastUnlockedAt: 'Yesterday, 19:22',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    packageName: 'com.whatsapp',
    category: 'social',
    locked: false,
    iconKey: 'chat',
    accentColor: '#2E6E52',
    relockDelay: '1m',
    hideNotifications: true,
    fakeCrashCover: false,
    hideFromRecents: true,
    strictMode: 'standard',
    unlockCount: 12,
    lastUnlockedAt: 'Yesterday, 22:08',
  },
  {
    id: 'chrome',
    name: 'Chrome',
    packageName: 'com.android.chrome',
    category: 'productivity',
    locked: false,
    iconKey: 'browser',
    accentColor: '#506470',
    relockDelay: '5m',
    hideNotifications: false,
    fakeCrashCover: false,
    hideFromRecents: false,
    strictMode: 'standard',
    unlockCount: 18,
    lastUnlockedAt: 'Today, 07:40',
  },
  {
    id: 'camera',
    name: 'Pixel Camera',
    packageName: 'com.google.android.GoogleCamera',
    category: 'media',
    locked: false,
    isPixelExclusive: true,
    iconKey: 'camera',
    accentColor: '#44484B',
    relockDelay: 'screen_off',
    hideNotifications: false,
    fakeCrashCover: false,
    hideFromRecents: false,
    strictMode: 'standard',
    unlockCount: 5,
    lastUnlockedAt: 'Yesterday, 14:11',
  },
  {
    id: 'recorder',
    name: 'Pixel Recorder',
    packageName: 'com.google.android.apps.recorder',
    category: 'media',
    locked: true,
    isPixelExclusive: true,
    iconKey: 'mic',
    accentColor: '#7D4B43',
    relockDelay: 'screen_off',
    hideNotifications: true,
    fakeCrashCover: false,
    hideFromRecents: true,
    strictMode: 'standard',
    unlockCount: 3,
    lastUnlockedAt: '2 days ago',
  },
  {
    id: 'passwords',
    name: 'Password Manager',
    packageName: 'com.google.android.apps.passwords',
    category: 'system',
    locked: true,
    isCriticalSystem: true,
    isPixelExclusive: true,
    iconKey: 'password',
    accentColor: '#4B5587',
    relockDelay: 'immediate',
    hideNotifications: true,
    fakeCrashCover: false,
    hideFromRecents: true,
    strictMode: 'dual',
    unlockCount: 7,
    lastUnlockedAt: 'Today, 08:19',
  },
];

export const INITIAL_ANTI_TAMPER: AntiTamperConfig = {
  deviceAdminLock: true,
  uninstallProtection: true,
  forceStopBlock: true,
  settingsAppGuard: true,
  developerOptionsBlock: true,
  safeModeShield: true,
  powerMenuLock: true,
  quickSettingsLock: true,
  adbProtection: true,
  packageInstallerBlock: true,
  factoryResetProtection: true,
  coolingOffHours: 24,
  pendingDisableUntil: null,
};

export const INITIAL_PRIVACY: PrivacyConfig = {
  biometricEnabled: true,
  faceUnlockEnabled: true,
  scrambledKeypad: true,
  invisiblePattern: false,
  hidePinFeedback: false,
  preventScreenshots: true,
  rotationLockOnPrompt: true,
  autoLockScreenOff: true,
  intruderSelfieEnabled: true,
  intruderThreshold: 3,
  maxFailedBeforeLockout: 3,
  soundAlarmOnTamper: false,
  fakeCrashGlobal: false,
  disguise: 'default',
  activeAuthMethod: 'pin',
  pinLength: 4,
};

export const INITIAL_WIFI: TrustedWifi[] = [
  {
    id: 'wifi-home',
    ssid: 'Studio-Home-5G',
    addedAt: 'Added 12 days ago',
    relaxRelock: true,
    enabled: true,
  },
  {
    id: 'wifi-work',
    ssid: 'Office-PixelNet',
    addedAt: 'Added 5 days ago',
    relaxRelock: false,
    enabled: true,
  },
];

export const INITIAL_BLUETOOTH: TrustedBluetooth[] = [
  {
    id: 'bt-watch',
    name: 'Pixel Watch 3',
    deviceClass: 'Wearable',
    addedAt: 'Paired 18 days ago',
    enabled: true,
  },
  {
    id: 'bt-buds',
    name: 'Pixel Buds Pro 2',
    deviceClass: 'Audio',
    addedAt: 'Paired 9 days ago',
    enabled: false,
  },
];

export const INITIAL_SCHEDULES: LockSchedule[] = [
  {
    id: 'sched-night',
    label: 'Overnight strict lock',
    startTime: '23:00',
    endTime: '06:30',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    mode: 'strict',
    enabled: true,
  },
  {
    id: 'sched-commute',
    label: 'Transit privacy window',
    startTime: '08:00',
    endTime: '09:30',
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    mode: 'lock_all',
    enabled: true,
  },
];

export const INITIAL_EVENTS: SecurityEvent[] = [
  {
    id: 'evt-1',
    type: 'uninstall_blocked',
    title: 'Uninstall attempt blocked',
    detail: 'Device Admin lock intercepted a removal request targeting Pixel App Lock.',
    appName: 'Package Installer',
    timestamp: 'Today, 08:37',
    severity: 'critical',
    simulated: true,
  },
  {
    id: 'evt-2',
    type: 'unlocked',
    title: 'Vault unlocked',
    detail: 'Authenticated with Class 3 Ultrasonic Fingerprint.',
    appName: 'Google Wallet',
    timestamp: 'Today, 08:11',
    severity: 'info',
    simulated: true,
  },
  {
    id: 'evt-3',
    type: 'settings_blocked',
    title: 'App Info access intercepted',
    detail: 'Prevented navigation to Force Stop controls in Android Settings.',
    appName: 'Settings',
    timestamp: 'Yesterday, 22:14',
    severity: 'warning',
    simulated: true,
  },
];

export const ANDROID_BLUEPRINT_CODE = `// Native Pixel Enforcement Blueprint (Android 15 / 16 · Device Owner Mode)
// Provision once via ADB on a fresh profile:
// adb shell dpm set-device-owner com.pixel.applock/.admin.PixelDeviceAdminReceiver

package com.pixel.applock.admin

import android.app.admin.DeviceAdminReceiver
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.os.UserManager

class PixelDeviceAdminReceiver : DeviceAdminReceiver() {

    fun enforceImpossibleToDisable(context: Context) {
        val dpm = context.getSystemService(DevicePolicyManager::class.java)
        val admin = ComponentName(context, PixelDeviceAdminReceiver::class.java)

        // 1. Block package uninstallation & clear-data actions
        dpm.setUninstallBlocked(admin, context.packageName, true)
        dpm.addUserRestriction(admin, UserManager.DISALLOW_UNINSTALL_APPS)
        dpm.addUserRestriction(admin, UserManager.DISALLOW_APPS_CONTROL)

        // 2. Block Safe Mode boot, USB Debugging & Factory Reset bypass
        dpm.addUserRestriction(admin, UserManager.DISALLOW_SAFE_BOOT)
        dpm.addUserRestriction(admin, UserManager.DISALLOW_DEBUGGING_FEATURES)
        dpm.addUserRestriction(admin, UserManager.DISALLOW_FACTORY_RESET)
        dpm.addUserRestriction(admin, UserManager.DISALLOW_ADD_USER)

        // 3. Hardware-backed BiometricPrompt (Class 3 Strong / Titan M2)
        // Require BIOMETRIC_STRONG | DEVICE_CREDENTIAL and FLAG_SECURE on overlay
    }
}

// Accessibility Service Policy Guard:
// - Monitors com.android.settings, com.android.vending, com.google.android.packageinstaller
// - Locks overlay with WindowManager.LayoutParams.FLAG_SECURE (blocks screenshots & Recents)
// - Auto-locks on ACTION_SCREEN_OFF with zero grace period for critical apps`;

export const DEFAULT_DEMO_PIN = '2580';
export const DEFAULT_DEMO_PATTERN = [0, 1, 4, 7, 8]; // Clean L-shape pattern on 3x3 grid
