import { useState, useEffect, useCallback, useMemo } from 'react';
import type {
  AntiTamperConfig,
  DisguiseId,
  EncryptedVaultItem,
  LockSchedule,
  PixelLockState,
  PixelPaletteId,
  PrivacyConfig,
  ProtectedApp,
  SecurityEvent,
  ThemeMode,
} from '../types/security';
import {
  DEFAULT_DEMO_PATTERN,
  DEFAULT_DEMO_PIN,
  INITIAL_ANTI_TAMPER,
  INITIAL_APPS,
  INITIAL_BLUETOOTH,
  INITIAL_EVENTS,
  INITIAL_PRIVACY,
  INITIAL_SCHEDULES,
  INITIAL_WIFI,
} from '../data/defaultData';
import {
  decryptVaultText,
  encryptVaultText,
  generateRecoveryKey,
  hashSecret,
  patternToString,
  verifySecret,
} from '../utils/crypto';

const STORAGE_KEY = 'pixel_app_lock_state_v1';

function formatNow(): string {
  const now = new Date();
  return `Today, ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}`;
}

export function getLockoutDurationSeconds(failedStreak: number): number {
  if (failedStreak >= 10) return 300;
  if (failedStreak >= 7) return 60;
  if (failedStreak >= 5) return 30;
  if (failedStreak >= 3) return 10;
  return 0;
}

export function usePixelLockStore() {
  const [state, setState] = useState<PixelLockState | null>(null);
  const [recoveryPreview, setRecoveryPreview] = useState<string | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as PixelLockState;
          if (!cancelled && parsed?.credentials?.pinHash && Array.isArray(parsed.apps)) {
            setState(parsed);
            setInitializing(false);
            return;
          }
        }
      } catch {
        // Re-initialize cleanly if stored JSON is corrupted
      }

      const [pinHashed, patternHashed] = await Promise.all([
        hashSecret(DEFAULT_DEMO_PIN),
        hashSecret(patternToString(DEFAULT_DEMO_PATTERN)),
      ]);
      const initialRecovery = generateRecoveryKey();
      const recoveryHashed = await hashSecret(initialRecovery);

      const initialState: PixelLockState = {
        deviceModel: 'Pixel 10 Pro',
        androidVersion: 'Android 16 · Material 3 Expressive',
        titanStatus: 'Titan M2 hardware profile',
        credentials: {
          pinHash: pinHashed.hash,
          pinSalt: pinHashed.salt,
          pinLength: 4,
          isDefaultPin: true,
          decoyPinHash: null,
          decoyPinSalt: null,
          patternHash: patternHashed.hash,
          patternSalt: patternHashed.salt,
          patternSize: 3,
          recoveryHash: recoveryHashed.hash,
          recoverySalt: recoveryHashed.salt,
          recoveryBackedUp: false,
          lastUpdatedAt: formatNow(),
        },
        apps: INITIAL_APPS,
        antiTamper: INITIAL_ANTI_TAMPER,
        privacy: INITIAL_PRIVACY,
        trustedWifi: INITIAL_WIFI,
        trustedBluetooth: INITIAL_BLUETOOTH,
        schedules: INITIAL_SCHEDULES,
        events: INITIAL_EVENTS,
        vaultItems: [],
        palette: 'hazel',
        themeMode: 'light',
        failedStreak: 0,
        lockoutUntil: null,
        consoleLocked: false,
        decoySessionActive: false,
      };

      if (!cancelled) {
        setState(initialState);
        setRecoveryPreview(initialRecovery);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(initialState));
        } catch {
          // Storage full or unavailable
        }
        setInitializing(false);
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const appendEvent = useCallback((event: Omit<SecurityEvent, 'id' | 'timestamp'>) => {
    setState((prev) => {
      if (!prev) return prev;
      const newEntry: SecurityEvent = {
        ...event,
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: formatNow(),
      };
      return {
        ...prev,
        events: [newEntry, ...prev.events].slice(0, 80),
      };
    });
  }, []);

  const toggleAppLock = useCallback((appId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const nextApps = prev.apps.map((app) =>
        app.id === appId ? { ...app, locked: !app.locked } : app
      );
      const changed = nextApps.find((a) => a.id === appId);
      const event: SecurityEvent = {
        id: `evt-${Date.now()}`,
        type: 'policy_changed',
        title: changed?.locked ? `${changed.name} locked` : `${changed?.name} unlocked`,
        detail: changed?.locked
          ? 'Added to Pixel App Lock protection ring.'
          : 'Removed from active lock ring.',
        appName: changed?.name,
        timestamp: formatNow(),
        severity: 'info',
      };
      return {
        ...prev,
        apps: nextApps,
        events: [event, ...prev.events].slice(0, 80),
      };
    });
  }, []);

  const updateAppConfig = useCallback((appId: string, patch: Partial<ProtectedApp>) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        apps: prev.apps.map((app) => (app.id === appId ? { ...app, ...patch } : app)),
      };
    });
  }, []);

  const applyLockPreset = useCallback((preset: 'essential' | 'finance' | 'all' | 'minimal') => {
    setState((prev) => {
      if (!prev) return prev;
      const nextApps = prev.apps.map((app) => {
        if (preset === 'all') return { ...app, locked: true };
        if (preset === 'essential') {
          return {
            ...app,
            locked: Boolean(app.isCriticalSystem) || app.category === 'finance' || app.id === 'photos' || app.id === 'messages' || app.id === 'signal',
          };
        }
        if (preset === 'finance') {
          return {
            ...app,
            locked: app.category === 'finance' || Boolean(app.isCriticalSystem),
          };
        }
        return { ...app, locked: Boolean(app.isCriticalSystem) };
      });
      const labelMap = {
        essential: 'Essential security preset applied',
        finance: 'Financial & system preset applied',
        all: 'All apps locked',
        minimal: 'System-only preset applied',
      };
      const evt: SecurityEvent = {
        id: `evt-${Date.now()}`,
        type: 'policy_changed',
        title: labelMap[preset],
        detail: `${nextApps.filter((a) => a.locked).length} of ${nextApps.length} apps now protected.`,
        timestamp: formatNow(),
        severity: 'info',
      };
      return {
        ...prev,
        apps: nextApps,
        events: [evt, ...prev.events].slice(0, 80),
      };
    });
  }, []);

  const updateAntiTamper = useCallback((patch: Partial<AntiTamperConfig>, label?: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const nextEvents = label
        ? [
            {
              id: `evt-${Date.now()}`,
              type: 'policy_changed' as const,
              title: label,
              detail: 'Anti-tamper shield policy updated.',
              timestamp: formatNow(),
              severity: 'warning' as const,
            },
            ...prev.events,
          ].slice(0, 80)
        : prev.events;
      return {
        ...prev,
        antiTamper: { ...prev.antiTamper, ...patch },
        events: nextEvents,
      };
    });
  }, []);

  const updatePrivacy = useCallback((patch: Partial<PrivacyConfig>) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        privacy: { ...prev.privacy, ...patch },
      };
    });
  }, []);

  const setDisguise = useCallback((disguise: DisguiseId) => {
    setState((prev) => {
      if (!prev) return prev;
      const evt: SecurityEvent = {
        id: `evt-${Date.now()}`,
        type: 'policy_changed',
        title: `Launcher disguise set to ${disguise}`,
        detail: 'Stealth app icon and display title updated.',
        timestamp: formatNow(),
        severity: 'info',
      };
      return {
        ...prev,
        privacy: { ...prev.privacy, disguise },
        events: [evt, ...prev.events].slice(0, 80),
      };
    });
  }, []);

  const setPalette = useCallback((palette: PixelPaletteId) => {
    setState((prev) => (prev ? { ...prev, palette } : prev));
  }, []);

  const setThemeMode = useCallback((themeMode: ThemeMode) => {
    setState((prev) => (prev ? { ...prev, themeMode } : prev));
  }, []);

  const setDeviceModel = useCallback((deviceModel: string) => {
    setState((prev) => (prev ? { ...prev, deviceModel } : prev));
  }, []);

  const verifyPinAttempt = useCallback(
    async (
      pin: string,
      options?: { appName?: string; snapshotDataUrl?: string }
    ): Promise<{ ok: boolean; isDecoy: boolean; lockedOutSeconds: number }> => {
      if (!state) return { ok: false, isDecoy: false, lockedOutSeconds: 0 };
      const now = Date.now();
      if (state.lockoutUntil && state.lockoutUntil > now) {
        return {
          ok: false,
          isDecoy: false,
          lockedOutSeconds: Math.ceil((state.lockoutUntil - now) / 1000),
        };
      }

      const isMaster = await verifySecret(pin, state.credentials.pinHash, state.credentials.pinSalt);
      if (isMaster) {
        setState((prev) => {
          if (!prev) return prev;
          const nextApps = options?.appName
            ? prev.apps.map((a) =>
                a.name === options.appName
                  ? { ...a, unlockCount: a.unlockCount + 1, lastUnlockedAt: formatNow() }
                  : a
              )
            : prev.apps;
          const evt: SecurityEvent = {
            id: `evt-${Date.now()}`,
            type: 'unlocked',
            title: options?.appName ? `${options.appName} unlocked` : 'Master PIN verified',
            detail: 'Salted PBKDF2-SHA256 verification succeeded.',
            appName: options?.appName,
            timestamp: formatNow(),
            severity: 'info',
          };
          return {
            ...prev,
            apps: nextApps,
            failedStreak: 0,
            lockoutUntil: null,
            decoySessionActive: false,
            consoleLocked: false,
            events: [evt, ...prev.events].slice(0, 80),
          };
        });
        return { ok: true, isDecoy: false, lockedOutSeconds: 0 };
      }

      if (state.credentials.decoyPinHash && state.credentials.decoyPinSalt) {
        const isDecoy = await verifySecret(
          pin,
          state.credentials.decoyPinHash,
          state.credentials.decoyPinSalt
        );
        if (isDecoy) {
          setState((prev) => {
            if (!prev) return prev;
            const evt: SecurityEvent = {
              id: `evt-${Date.now()}`,
              type: 'decoy_triggered',
              title: 'Decoy vault activated',
              detail: 'Duress PIN entered; sanitized workspace displayed silently.',
              appName: options?.appName,
              timestamp: formatNow(),
              severity: 'critical',
            };
            return {
              ...prev,
              failedStreak: 0,
              lockoutUntil: null,
              decoySessionActive: true,
              consoleLocked: false,
              events: [evt, ...prev.events].slice(0, 80),
            };
          });
          return { ok: true, isDecoy: true, lockedOutSeconds: 0 };
        }
      }

      const nextStreak = state.failedStreak + 1;
      const lockoutSecs = getLockoutDurationSeconds(nextStreak);
      const shouldCaptureIntruder =
        state.privacy.intruderSelfieEnabled && nextStreak >= state.privacy.intruderThreshold;

      setState((prev) => {
        if (!prev) return prev;
        const newEvents: SecurityEvent[] = [
          {
            id: `evt-${Date.now()}`,
            type: shouldCaptureIntruder ? 'intruder_captured' : 'failed_pin',
            title: shouldCaptureIntruder
              ? `Intruder alert · ${nextStreak} failed attempts`
              : `Incorrect PIN attempt`,
            detail: shouldCaptureIntruder
              ? `Threshold reached on ${options?.appName ?? 'Pixel App Lock'}. Snapshot metadata recorded.`
              : `Failed credential entry targeting ${options?.appName ?? 'Pixel App Lock'}.`,
            appName: options?.appName,
            timestamp: formatNow(),
            severity: shouldCaptureIntruder ? 'critical' : 'warning',
            attempts: nextStreak,
            snapshotDataUrl: shouldCaptureIntruder ? options?.snapshotDataUrl : undefined,
          },
        ];
        if (lockoutSecs > 0) {
          newEvents.unshift({
            id: `evt-${Date.now() + 1}`,
            type: 'lockout_started',
            title: `Security cooldown active (${lockoutSecs}s)`,
            detail: `Too many failed entries. Verification temporarily paused.`,
            timestamp: formatNow(),
            severity: 'critical',
            attempts: nextStreak,
          });
        }
        return {
          ...prev,
          failedStreak: nextStreak,
          lockoutUntil: lockoutSecs > 0 ? Date.now() + lockoutSecs * 1000 : null,
          events: [...newEvents, ...prev.events].slice(0, 80),
        };
      });

      return { ok: false, isDecoy: false, lockedOutSeconds: lockoutSecs };
    },
    [state]
  );

  const verifyPatternAttempt = useCallback(
    async (nodes: number[], appName?: string): Promise<{ ok: boolean; lockedOutSeconds: number }> => {
      if (!state) return { ok: false, lockedOutSeconds: 0 };
      const now = Date.now();
      if (state.lockoutUntil && state.lockoutUntil > now) {
        return {
          ok: false,
          lockedOutSeconds: Math.ceil((state.lockoutUntil - now) / 1000),
        };
      }

      const ok = await verifySecret(
        patternToString(nodes),
        state.credentials.patternHash,
        state.credentials.patternSalt
      );
      if (ok) {
        setState((prev) => {
          if (!prev) return prev;
          const evt: SecurityEvent = {
            id: `evt-${Date.now()}`,
            type: 'unlocked',
            title: appName ? `${appName} unlocked` : 'Pattern verified',
            detail: 'Unlock pattern matched securely.',
            appName,
            timestamp: formatNow(),
            severity: 'info',
          };
          return {
            ...prev,
            failedStreak: 0,
            lockoutUntil: null,
            consoleLocked: false,
            decoySessionActive: false,
            events: [evt, ...prev.events].slice(0, 80),
          };
        });
        return { ok: true, lockedOutSeconds: 0 };
      }

      const nextStreak = state.failedStreak + 1;
      const lockoutSecs = getLockoutDurationSeconds(nextStreak);
      setState((prev) => {
        if (!prev) return prev;
        const evt: SecurityEvent = {
          id: `evt-${Date.now()}`,
          type: 'failed_pattern',
          title: 'Incorrect pattern drawn',
          detail: `Attempt #${nextStreak} rejected for ${appName ?? 'Pixel App Lock'}.`,
          appName,
          timestamp: formatNow(),
          severity: nextStreak >= 3 ? 'critical' : 'warning',
          attempts: nextStreak,
        };
        return {
          ...prev,
          failedStreak: nextStreak,
          lockoutUntil: lockoutSecs > 0 ? Date.now() + lockoutSecs * 1000 : null,
          events: [evt, ...prev.events].slice(0, 80),
        };
      });
      return { ok: false, lockedOutSeconds: lockoutSecs };
    },
    [state]
  );

  const verifyRecoveryKey = useCallback(
    async (key: string): Promise<boolean> => {
      if (!state) return false;
      const normalized = key.trim().toUpperCase();
      return verifySecret(normalized, state.credentials.recoveryHash, state.credentials.recoverySalt);
    },
    [state]
  );

  const updateMasterPin = useCallback(async (newPin: string) => {
    const length = newPin.length as 4 | 6 | 8;
    const hashed = await hashSecret(newPin);
    setState((prev) => {
      if (!prev) return prev;
      const evt: SecurityEvent = {
        id: `evt-${Date.now()}`,
        type: 'policy_changed',
        title: 'Master PIN updated',
        detail: `Replaced with a new ${length}-digit salted PBKDF2-SHA256 credential.`,
        timestamp: formatNow(),
        severity: 'info',
      };
      return {
        ...prev,
        credentials: {
          ...prev.credentials,
          pinHash: hashed.hash,
          pinSalt: hashed.salt,
          pinLength: length,
          isDefaultPin: false,
          lastUpdatedAt: formatNow(),
        },
        privacy: {
          ...prev.privacy,
          pinLength: length,
        },
        events: [evt, ...prev.events].slice(0, 80),
      };
    });
  }, []);

  const updateDecoyPin = useCallback(async (newDecoyPin: string | null) => {
    if (!newDecoyPin) {
      setState((prev) =>
        prev
          ? {
              ...prev,
              credentials: { ...prev.credentials, decoyPinHash: null, decoyPinSalt: null },
            }
          : prev
      );
      return;
    }
    const hashed = await hashSecret(newDecoyPin);
    setState((prev) => {
      if (!prev) return prev;
      const evt: SecurityEvent = {
        id: `evt-${Date.now()}`,
        type: 'policy_changed',
        title: 'Decoy duress PIN configured',
        detail: 'Entering this PIN opens an empty sanitized session.',
        timestamp: formatNow(),
        severity: 'info',
      };
      return {
        ...prev,
        credentials: {
          ...prev.credentials,
          decoyPinHash: hashed.hash,
          decoyPinSalt: hashed.salt,
        },
        events: [evt, ...prev.events].slice(0, 80),
      };
    });
  }, []);

  const updatePattern = useCallback(async (nodes: number[]) => {
    const hashed = await hashSecret(patternToString(nodes));
    setState((prev) => {
      if (!prev) return prev;
      const evt: SecurityEvent = {
        id: `evt-${Date.now()}`,
        type: 'policy_changed',
        title: 'Unlock pattern updated',
        detail: `Saved a new ${nodes.length}-node salted pattern hash.`,
        timestamp: formatNow(),
        severity: 'info',
      };
      return {
        ...prev,
        credentials: {
          ...prev.credentials,
          patternHash: hashed.hash,
          patternSalt: hashed.salt,
          lastUpdatedAt: formatNow(),
        },
        events: [evt, ...prev.events].slice(0, 80),
      };
    });
  }, []);

  const rotateRecoveryKey = useCallback(async (): Promise<string> => {
    const newKey = generateRecoveryKey();
    const hashed = await hashSecret(newKey);
    setRecoveryPreview(newKey);
    setState((prev) => {
      if (!prev) return prev;
      const evt: SecurityEvent = {
        id: `evt-${Date.now()}`,
        type: 'policy_changed',
        title: 'Recovery key rotated',
        detail: 'Generated a fresh 16-character emergency hardware recovery code.',
        timestamp: formatNow(),
        severity: 'warning',
      };
      return {
        ...prev,
        credentials: {
          ...prev.credentials,
          recoveryHash: hashed.hash,
          recoverySalt: hashed.salt,
          recoveryBackedUp: true,
        },
        events: [evt, ...prev.events].slice(0, 80),
      };
    });
    return newKey;
  }, []);

  const markRecoveryBackedUp = useCallback(() => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            credentials: { ...prev.credentials, recoveryBackedUp: true },
          }
        : prev
    );
  }, []);

  const clearEvents = useCallback(() => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            events: [
              {
                id: `evt-${Date.now()}`,
                type: 'policy_changed',
                title: 'Audit log cleared',
                detail: 'Previous entries removed after Master PIN verification.',
                timestamp: formatNow(),
                severity: 'info',
              },
            ],
          }
        : prev
    );
  }, []);

  const addTrustedWifi = useCallback((ssid: string) => {
    const clean = ssid.trim();
    if (!clean) return;
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        trustedWifi: [
          ...prev.trustedWifi,
          {
            id: `wifi-${Date.now()}`,
            ssid: clean,
            addedAt: 'Added just now',
            relaxRelock: true,
            enabled: true,
          },
        ],
      };
    });
  }, []);

  const toggleTrustedWifi = useCallback((id: string) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            trustedWifi: prev.trustedWifi.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w)),
          }
        : prev
    );
  }, []);

  const removeTrustedWifi = useCallback((id: string) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            trustedWifi: prev.trustedWifi.filter((w) => w.id !== id),
          }
        : prev
    );
  }, []);

  const toggleTrustedBluetooth = useCallback((id: string) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            trustedBluetooth: prev.trustedBluetooth.map((b) =>
              b.id === id ? { ...b, enabled: !b.enabled } : b
            ),
          }
        : prev
    );
  }, []);

  const toggleSchedule = useCallback((id: string) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            schedules: prev.schedules.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
          }
        : prev
    );
  }, []);

  const addSchedule = useCallback((schedule: Omit<LockSchedule, 'id'>) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            schedules: [...prev.schedules, { ...schedule, id: `sched-${Date.now()}` }],
          }
        : prev
    );
  }, []);

  const removeSchedule = useCallback((id: string) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            schedules: prev.schedules.filter((s) => s.id !== id),
          }
        : prev
    );
  }, []);

  const addVaultItem = useCallback(
    async (title: string, content: string, category: EncryptedVaultItem['category']) => {
      if (!state) return;
      const encrypted = await encryptVaultText(
        content,
        state.credentials.pinHash,
        state.credentials.pinSalt
      );
      const item: EncryptedVaultItem = {
        id: `vault-${Date.now()}`,
        title: title.trim() || 'Untitled note',
        category,
        createdAt: formatNow(),
        updatedAt: formatNow(),
        iv: encrypted.iv,
        ciphertext: encrypted.ciphertext,
      };
      setState((prev) => (prev ? { ...prev, vaultItems: [item, ...prev.vaultItems] } : prev));
      appendEvent({
        type: 'policy_changed',
        title: 'Encrypted vault item stored',
        detail: `AES-GCM 256-bit sealed entry: ${item.title}.`,
        severity: 'info',
      });
    },
    [state, appendEvent]
  );

  const decryptVaultItem = useCallback(
    async (item: EncryptedVaultItem): Promise<string> => {
      if (!state) return '';
      return decryptVaultText(
        item.ciphertext,
        item.iv,
        state.credentials.pinHash,
        state.credentials.pinSalt
      );
    },
    [state]
  );

  const deleteVaultItem = useCallback((id: string) => {
    setState((prev) =>
      prev ? { ...prev, vaultItems: prev.vaultItems.filter((item) => item.id !== id) } : prev
    );
  }, []);

  const lockConsoleNow = useCallback(() => {
    setState((prev) => (prev ? { ...prev, consoleLocked: true } : prev));
  }, []);

  const exitDecoySession = useCallback(() => {
    setState((prev) => (prev ? { ...prev, decoySessionActive: false } : prev));
  }, []);

  const scheduleCoolingOff = useCallback((hours: number) => {
    setState((prev) => {
      if (!prev) return prev;
      const evt: SecurityEvent = {
        id: `evt-${Date.now()}`,
        type: 'policy_changed',
        title: `Disable cooling-off started (${hours}h)`,
        detail: 'Protection remains locked until the mandatory waiting period finishes.',
        timestamp: formatNow(),
        severity: 'critical',
      };
      return {
        ...prev,
        antiTamper: {
          ...prev.antiTamper,
          pendingDisableUntil: Date.now() + hours * 60 * 60 * 1000,
        },
        events: [evt, ...prev.events].slice(0, 80),
      };
    });
  }, []);

  const cancelCoolingOff = useCallback(() => {
    setState((prev) => {
      if (!prev) return prev;
      const evt: SecurityEvent = {
        id: `evt-${Date.now()}`,
        type: 'policy_changed',
        title: 'Pending disable aborted',
        detail: 'Device Admin anti-tamper lock stays enforced.',
        timestamp: formatNow(),
        severity: 'info',
      };
      return {
        ...prev,
        antiTamper: {
          ...prev.antiTamper,
          pendingDisableUntil: null,
        },
        events: [evt, ...prev.events].slice(0, 80),
      };
    });
  }, []);

  const triggerSimulatedLockout = useCallback((seconds = 10) => {
    setState((prev) => {
      if (!prev) return prev;
      const evt: SecurityEvent = {
        id: `evt-${Date.now()}`,
        type: 'intruder_captured',
        title: 'Intruder simulation triggered',
        detail: `3 rapid failed attempts simulated; ${seconds}s cooldown engaged.`,
        appName: 'Google Wallet',
        timestamp: formatNow(),
        severity: 'critical',
        attempts: 3,
        simulated: true,
      };
      return {
        ...prev,
        failedStreak: Math.max(prev.failedStreak, 3),
        lockoutUntil: Date.now() + seconds * 1000,
        events: [evt, ...prev.events].slice(0, 80),
      };
    });
  }, []);

  const checklist = useMemo(() => {
    if (!state) return [];
    const criticalAppsLocked = state.apps
      .filter((a) => a.isCriticalSystem)
      .every((a) => a.locked);
    return [
      {
        id: 'pin_custom',
        label: 'Custom Master PIN configured',
        done: !state.credentials.isDefaultPin,
        target: 'settings' as const,
        hint: 'Replace the default demo PIN (2580) with your own code.',
      },
      {
        id: 'anti_disable',
        label: 'Device Admin & uninstall block active',
        done: state.antiTamper.deviceAdminLock && state.antiTamper.uninstallProtection,
        target: 'shield' as const,
        hint: 'Prevents removal from Settings or Play Store.',
      },
      {
        id: 'force_stop',
        label: 'Force-stop & Safe Mode shields active',
        done: state.antiTamper.forceStopBlock && state.antiTamper.safeModeShield,
        target: 'shield' as const,
        hint: 'Blocks common Android bypass vectors.',
      },
      {
        id: 'critical_apps',
        label: 'System & security apps locked',
        done: criticalAppsLocked,
        target: 'apps' as const,
        hint: 'Locks Settings, Play Store, and Password Manager.',
      },
      {
        id: 'scrambled',
        label: 'Scrambled keypad anti-spy enabled',
        done: state.privacy.scrambledKeypad,
        target: 'settings' as const,
        hint: 'Randomizes keypad order to block shoulder-surfing.',
      },
      {
        id: 'intruder',
        label: 'Intruder capture threshold active',
        done: state.privacy.intruderSelfieEnabled,
        target: 'logs' as const,
        hint: 'Logs failed attempt bursts automatically.',
      },
      {
        id: 'decoy',
        label: 'Duress / decoy PIN configured',
        done: Boolean(state.credentials.decoyPinHash),
        target: 'settings' as const,
        hint: 'Opens a clean decoy screen under coercion.',
      },
      {
        id: 'recovery',
        label: 'Emergency recovery key saved',
        done: state.credentials.recoveryBackedUp,
        target: 'settings' as const,
        hint: 'Required to override Anti-Disable locks.',
      },
      {
        id: 'screenshots',
        label: 'Recents & screenshot blocking (FLAG_SECURE)',
        done: state.privacy.preventScreenshots,
        target: 'settings' as const,
        hint: 'Hides app previews from task switcher and capture.',
      },
    ];
  }, [state]);

  return {
    state,
    initializing,
    recoveryPreview,
    checklist,
    appendEvent,
    toggleAppLock,
    updateAppConfig,
    applyLockPreset,
    updateAntiTamper,
    updatePrivacy,
    setDisguise,
    setPalette,
    setThemeMode,
    setDeviceModel,
    verifyPinAttempt,
    verifyPatternAttempt,
    verifyRecoveryKey,
    updateMasterPin,
    updateDecoyPin,
    updatePattern,
    rotateRecoveryKey,
    markRecoveryBackedUp,
    clearEvents,
    addTrustedWifi,
    toggleTrustedWifi,
    removeTrustedWifi,
    toggleTrustedBluetooth,
    toggleSchedule,
    addSchedule,
    removeSchedule,
    addVaultItem,
    decryptVaultItem,
    deleteVaultItem,
    lockConsoleNow,
    exitDecoySession,
    scheduleCoolingOff,
    cancelCoolingOff,
    triggerSimulatedLockout,
  };
}
