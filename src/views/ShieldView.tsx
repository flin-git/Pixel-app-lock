import { useState, useEffect } from 'react';
import { Button, Drawer, IconButton, Switch, useTheme } from '@mui/material';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import CodeRoundedIcon from '@mui/icons-material/CodeRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import type { AntiTamperConfig, LockPromptRequest, SecurityEvent } from '../types/security';
import { ANDROID_BLUEPRINT_CODE } from '../data/defaultData';

interface ShieldViewProps {
  antiTamper: AntiTamperConfig;
  onUpdateAntiTamper: (patch: Partial<AntiTamperConfig>, label?: string) => void;
  onRequestVerification: (req: LockPromptRequest) => void;
  onLogEvent: (event: Omit<SecurityEvent, 'id' | 'timestamp'>) => void;
  onScheduleCoolingOff: (hours: number) => void;
  onCancelCoolingOff: () => void;
  onTriggerSimulatedLockout: (secs?: number) => void;
  onNotify: (msg: string) => void;
}

const SHIELD_ITEMS: Array<{
  key: keyof Pick<
    AntiTamperConfig,
    | 'deviceAdminLock'
    | 'uninstallProtection'
    | 'forceStopBlock'
    | 'settingsAppGuard'
    | 'developerOptionsBlock'
    | 'safeModeShield'
    | 'powerMenuLock'
    | 'quickSettingsLock'
    | 'adbProtection'
    | 'packageInstallerBlock'
    | 'factoryResetProtection'
  >;
  title: string;
  description: string;
  critical?: boolean;
}> = [
  {
    key: 'deviceAdminLock',
    title: 'Device Admin lock',
    description: 'Binds Pixel App Lock as an active administrator to block standard removal.',
    critical: true,
  },
  {
    key: 'uninstallProtection',
    title: 'Uninstall protection',
    description: 'Requires Master PIN plus emergency recovery key before uninstallation.',
    critical: true,
  },
  {
    key: 'forceStopBlock',
    title: 'Force-stop & Clear Data block',
    description: 'Immediately covers App Info controls before a background kill can execute.',
    critical: true,
  },
  {
    key: 'settingsAppGuard',
    title: 'Settings & Accessibility guard',
    description: 'Prevents unauthorized toggling of Accessibility or Usage Access permissions.',
    critical: true,
  },
  {
    key: 'safeModeShield',
    title: 'Safe Mode boot shield',
    description: 'Enforces Device Owner policy blocking DISALLOW_SAFE_BOOT bypass attempts.',
  },
  {
    key: 'developerOptionsBlock',
    title: 'Developer Options lock',
    description: 'Locks Developer Options to stop mock locations or process limit changes.',
  },
  {
    key: 'adbProtection',
    title: 'USB Debugging (ADB) block',
    description: 'Blocks external shell commands attempting to remove lock services.',
  },
  {
    key: 'packageInstallerBlock',
    title: 'Package Installer interception',
    description: 'Requires authentication before installing APKs or modifying existing packages.',
  },
  {
    key: 'powerMenuLock',
    title: 'Power menu lock on lockscreen',
    description: 'Prevents turning off or rebooting the Pixel device while it is locked.',
  },
  {
    key: 'quickSettingsLock',
    title: 'Quick Settings tile guard',
    description: 'Blocks Airplane Mode, Wi-Fi, and Mobile Data toggles from the lock shade.',
  },
  {
    key: 'factoryResetProtection',
    title: 'Factory reset restriction',
    description: 'Requires owner credentials before initiating a device wipe via Settings.',
  },
];

export function ShieldView({
  antiTamper,
  onUpdateAntiTamper,
  onRequestVerification,
  onLogEvent,
  onScheduleCoolingOff,
  onCancelCoolingOff,
  onTriggerSimulatedLockout,
  onNotify,
}: ShieldViewProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [blueprintOpen, setBlueprintOpen] = useState(false);
  const [coolingRemaining, setCoolingRemaining] = useState<string | null>(null);

  useEffect(() => {
    if (!antiTamper.pendingDisableUntil) {
      setCoolingRemaining(null);
      return;
    }
    const update = () => {
      const diff = antiTamper.pendingDisableUntil! - Date.now();
      if (diff <= 0) {
        setCoolingRemaining('Cooling-off period completed');
        return;
      }
      const hours = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setCoolingRemaining(`${hours}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`);
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [antiTamper.pendingDisableUntil]);

  const activeCount = SHIELD_ITEMS.filter((item) => antiTamper[item.key]).length;

  const handleToggleShield = (item: (typeof SHIELD_ITEMS)[number]) => {
    const currentlyEnabled = antiTamper[item.key];
    if (!currentlyEnabled) {
      onUpdateAntiTamper({ [item.key]: true }, `${item.title} enabled`);
      onNotify(`${item.title} enabled.`);
      return;
    }

    // Disabling ANY shield requires authentication; critical shields require recovery key!
    onRequestVerification({
      reason: 'disable_protection',
      title: `Disable ${item.title}?`,
      subtitle: item.critical
        ? 'Critical anti-disable shield. Enter your emergency recovery key to override.'
        : 'Confirm your Master PIN or pattern to weaken this protection.',
      requireRecovery: Boolean(item.critical),
      onSuccess: () => {
        onUpdateAntiTamper({ [item.key]: false }, `${item.title} disabled`);
        onNotify(`${item.title} disabled after verification.`);
      },
    });
  };

  const simulateAttack = (
    type: 'uninstall' | 'force_stop' | 'safe_mode' | 'adb' | 'power_menu' | 'intruder'
  ) => {
    if (type === 'intruder') {
      onTriggerSimulatedLockout(10);
      onRequestVerification({
        reason: 'tamper_override',
        title: 'Intruder cooldown active',
        subtitle: '3 failed attempts simulated. Keypad locked for 10 seconds.',
      });
      return;
    }

    const map = {
      uninstall: {
        eventType: 'uninstall_blocked' as const,
        title: 'Uninstall blocked by Device Admin',
        detail: 'Simulated removal request halted. Master recovery key required.',
        promptTitle: 'Uninstall blocked',
        promptSub: 'Device Admin lock prevented removing Pixel App Lock.',
        appName: 'Package Installer',
      },
      force_stop: {
        eventType: 'force_stop_blocked' as const,
        title: 'Force-stop attempt intercepted',
        detail: 'Simulated tap on Settings → Force Stop was immediately covered.',
        promptTitle: 'Force Stop intercepted',
        promptSub: 'Verify your identity to access App Info controls.',
        appName: 'Settings',
      },
      safe_mode: {
        eventType: 'safe_mode_blocked' as const,
        title: 'Safe Mode bypass blocked',
        detail: 'DISALLOW_SAFE_BOOT policy prevented booting into Safe Mode.',
        promptTitle: 'Safe Mode restricted',
        promptSub: 'Boot restriction enforced by Device Owner profile.',
        appName: 'System UI',
      },
      adb: {
        eventType: 'adb_blocked' as const,
        title: 'USB Debugging request blocked',
        detail: 'Blocked unauthorized ADB command attempting to inspect packages.',
        promptTitle: 'ADB access blocked',
        promptSub: 'Owner verification required to enable USB Debugging.',
        appName: 'Developer Options',
      },
      power_menu: {
        eventType: 'power_menu_blocked' as const,
        title: 'Lockscreen power-off blocked',
        detail: 'Prevented shutdown while Pixel device remains locked.',
        promptTitle: 'Power menu locked',
        promptSub: 'Unlock the device before powering off or switching to Airplane Mode.',
        appName: 'Power Menu',
      },
    }[type];

    onLogEvent({
      type: map.eventType,
      title: map.title,
      detail: map.detail,
      appName: map.appName,
      severity: 'critical',
      simulated: true,
    });

    onRequestVerification({
      reason: 'tamper_override',
      title: map.promptTitle,
      subtitle: map.promptSub,
      requireRecovery: type === 'uninstall',
      onSuccess: () => onNotify('Owner verified. Shield event logged.'),
    });
  };

  const handleCopyBlueprint = async () => {
    try {
      await navigator.clipboard.writeText(ANDROID_BLUEPRINT_CODE);
      onNotify('Native Kotlin Device Owner blueprint copied.');
    } catch {
      onNotify('Could not access clipboard.');
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Anti-tamper shield</h1>
          <p className="mt-1 text-sm" style={{ color: theme.palette.text.secondary }}>
            <span className="tabular-nums font-medium">{activeCount}</span> of{' '}
            <span className="tabular-nums">{SHIELD_ITEMS.length}</span> bypass defenses enforced ·
            Disabling critical locks requires your emergency recovery key.
          </p>
        </div>
        <Button
          variant="outlined"
          startIcon={<CodeRoundedIcon />}
          onClick={() => setBlueprintOpen(true)}
        >
          Android Device Owner blueprint
        </Button>
      </div>

      {/* Pending Cooling-Off Banner */}
      {antiTamper.pendingDisableUntil && (
        <div
          className="flex flex-col justify-between gap-4 rounded-[24px] p-5 sm:flex-row sm:items-center"
          style={{
            backgroundColor: isDark ? '#3A2322' : '#FCECEB',
            color: isDark ? '#F5C4C0' : '#7D1D17',
          }}
        >
          <div className="flex items-start gap-3">
            <WarningAmberRoundedIcon sx={{ mt: 0.25 }} />
            <div>
              <p className="text-sm font-semibold">
                Mandatory cooling-off delay active
              </p>
              <p className="mt-0.5 text-xs">
                Anti-disable remains enforced for{' '}
                <span className="font-mono-data font-semibold">{coolingRemaining}</span>.
              </p>
            </div>
          </div>
          <Button variant="contained" color="error" size="small" onClick={onCancelCoolingOff}>
            Abort &amp; keep locked
          </Button>
        </div>
      )}

      {/* Main Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Shield Toggles */}
        <div
          className="rounded-[28px] p-6 sm:p-7 lg:col-span-7"
          style={{
            backgroundColor: theme.palette.background.paper,
            border: `1px solid ${theme.palette.divider}`,
          }}
        >
          <h2 className="text-xl font-semibold">Hardened protection layers</h2>
          <p className="mt-1 text-sm" style={{ color: theme.palette.text.secondary }}>
            Every disable action triggers an interactive credential gate so no one can turn off
            Pixel App Lock without authorization.
          </p>

          <div className="mt-4 divide-y" style={{ borderColor: theme.palette.divider }}>
            {SHIELD_ITEMS.map((item) => {
              const checked = antiTamper[item.key];
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 py-4"
                  style={{ borderColor: theme.palette.divider }}
                >
                  <div className="pr-3">
                    <p className="text-sm font-semibold">
                      {item.title}
                      {item.critical && (
                        <span
                          className="ml-2 text-xs font-normal"
                          style={{ color: theme.palette.primary.main }}
                        >
                          · Recovery key required to turn off
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs" style={{ color: theme.palette.text.secondary }}>
                      {item.description}
                    </p>
                  </div>
                  <Switch checked={checked} onChange={() => handleToggleShield(item)} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Attack Test Bench + Cooling-Off Policy */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          <div
            className="rounded-[28px] p-6 sm:p-7"
            style={{
              backgroundColor: theme.palette.background.paper,
              border: `1px solid ${theme.palette.divider}`,
            }}
          >
            <h2 className="text-xl font-semibold">Attack test bench</h2>
            <p className="mt-1 text-sm" style={{ color: theme.palette.text.secondary }}>
              Simulate real bypass attempts to verify how Pixel App Lock intercepts and logs them.
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              {[
                { id: 'uninstall', label: 'Simulate uninstall attempt' },
                { id: 'force_stop', label: 'Simulate Force Stop in Settings' },
                { id: 'safe_mode', label: 'Simulate Safe Mode reboot' },
                { id: 'adb', label: 'Simulate USB Debugging (ADB)' },
                { id: 'power_menu', label: 'Simulate lockscreen power-off' },
                { id: 'intruder', label: 'Simulate 3× failed PIN lockout' },
              ].map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() =>
                    simulateAttack(
                      btn.id as 'uninstall' | 'force_stop' | 'safe_mode' | 'adb' | 'power_menu' | 'intruder'
                    )
                  }
                  className="flex min-h-[48px] w-full items-center justify-between rounded-2xl px-4 text-left text-sm font-medium transition-colors hover:opacity-90 active:scale-[0.99]"
                  style={{
                    backgroundColor: isDark ? '#1E2521' : '#EFF3EE',
                  }}
                >
                  <span>{btn.label}</span>
                  <PlayArrowRoundedIcon sx={{ fontSize: 18, color: theme.palette.primary.main }} />
                </button>
              ))}
            </div>
          </div>

          <div
            className="rounded-[28px] p-6 sm:p-7"
            style={{
              backgroundColor: theme.palette.background.paper,
              border: `1px solid ${theme.palette.divider}`,
            }}
          >
            <div className="flex items-center gap-2.5">
              <ShieldRoundedIcon sx={{ color: theme.palette.primary.main }} />
              <h2 className="text-lg font-semibold">24-hour disable cooling-off</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: theme.palette.text.secondary }}>
              Even with the Master PIN, scheduling a complete disable starts a mandatory waiting
              window so you can abort any coerced change. Note: browser sandboxes cannot enforce OS
              Device Admin directly; open the Android blueprint to deploy on a physical Pixel.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {!antiTamper.pendingDisableUntil ? (
                <Button
                  variant="outlined"
                  color="error"
                  onClick={() =>
                    onRequestVerification({
                      reason: 'disable_protection',
                      title: 'Start 24-hour cooling-off?',
                      subtitle: 'Enter your emergency recovery key to request a timed disable.',
                      requireRecovery: true,
                      onSuccess: () => {
                        onScheduleCoolingOff(antiTamper.coolingOffHours);
                        onNotify('24-hour cooling-off countdown started.');
                      },
                    })
                  }
                >
                  Request timed disable
                </Button>
              ) : (
                <Button variant="contained" onClick={onCancelCoolingOff}>
                  Cancel cooling-off &amp; keep locked
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Android Enforcement Blueprint Drawer */}
      <Drawer
        anchor="right"
        open={blueprintOpen}
        onClose={() => setBlueprintOpen(false)}
        slotProps={{
          paper: {
            sx: { width: { xs: '100%', sm: 620 }, p: 3 },
          },
        }}
      >
        <div className="flex h-full flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">Android Device Owner blueprint</h2>
              <p className="mt-1 text-sm" style={{ color: theme.palette.text.secondary }}>
                Exact native Kotlin &amp; ADB Device Policy Manager code for enforcing
                impossible-to-disable protection on physical Google Pixel hardware.
              </p>
            </div>
            <IconButton onClick={() => setBlueprintOpen(false)} aria-label="Close blueprint">
              <CloseRoundedIcon />
            </IconButton>
          </div>

          <div
            className="flex-1 overflow-auto rounded-2xl p-4"
            style={{
              backgroundColor: isDark ? '#0B0E0C' : '#141916',
              color: '#DCE7DF',
            }}
          >
            <pre className="font-mono-data text-xs leading-relaxed whitespace-pre-wrap">
              {ANDROID_BLUEPRINT_CODE}
            </pre>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outlined" onClick={() => setBlueprintOpen(false)}>
              Close
            </Button>
            <Button
              variant="contained"
              startIcon={<ContentCopyRoundedIcon />}
              onClick={() => void handleCopyBlueprint()}
            >
              Copy Kotlin code
            </Button>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
