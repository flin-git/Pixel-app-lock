import { Button, LinearProgress, useTheme } from '@mui/material';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import type { NavSection, PixelLockState, ProtectedApp } from '../types/security';
import { AppIconBadge } from '../components/AppIconBadge';
import { DEFAULT_DEMO_PIN } from '../data/defaultData';

interface OverviewViewProps {
  state: PixelLockState;
  checklist: Array<{
    id: string;
    label: string;
    done: boolean;
    target: NavSection;
    hint: string;
  }>;
  onNavigate: (section: NavSection) => void;
  onTestAppLock: (app: ProtectedApp) => void;
  onOpenGeneralTest: () => void;
  onLockConsole: () => void;
}

export function OverviewView({
  state,
  checklist,
  onNavigate,
  onTestAppLock,
  onOpenGeneralTest,
  onLockConsole,
}: OverviewViewProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const lockedApps = state.apps.filter((a) => a.locked);
  const shieldFlags = [
    state.antiTamper.deviceAdminLock,
    state.antiTamper.uninstallProtection,
    state.antiTamper.forceStopBlock,
    state.antiTamper.settingsAppGuard,
    state.antiTamper.developerOptionsBlock,
    state.antiTamper.safeModeShield,
    state.antiTamper.powerMenuLock,
    state.antiTamper.quickSettingsLock,
    state.antiTamper.adbProtection,
    state.antiTamper.packageInstallerBlock,
    state.antiTamper.factoryResetProtection,
  ];
  const activeShields = shieldFlags.filter(Boolean).length;
  const completedChecks = checklist.filter((c) => c.done).length;
  const alertCount = state.events.filter((e) => e.severity !== 'info').length;
  const readinessPct = Math.round((completedChecks / Math.max(1, checklist.length)) * 100);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 animate-fade-in">
      {/* Hero Split */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div
          className="flex flex-col justify-between rounded-[28px] p-7 sm:p-9 lg:col-span-7"
          style={{
            backgroundColor: theme.palette.background.paper,
            border: `1px solid ${theme.palette.divider}`,
          }}
        >
          <div>
            <p className="text-xs font-medium" style={{ color: theme.palette.text.secondary }}>
              {state.deviceModel} · {state.androidVersion} · {state.titanStatus}
            </p>
            <h1
              className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl"
              style={{ textWrap: 'balance', lineHeight: 1.12 }}
            >
              App security engineered exclusively for Pixel.
            </h1>
            <p
              className="mt-4 max-w-xl text-[15px] leading-relaxed"
              style={{ color: theme.palette.text.secondary }}
            >
              Lock sensitive apps, block uninstall and Force Stop bypasses, capture failed
              access attempts, and store encrypted notes locally using salted PBKDF2-SHA256
              and AES-GCM 256-bit cryptography.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              variant="contained"
              size="large"
              startIcon={<LockRoundedIcon />}
              onClick={onOpenGeneralTest}
            >
              Test lock screen
            </Button>
            <Button
              variant="outlined"
              size="large"
              startIcon={<ShieldRoundedIcon />}
              onClick={onLockConsole}
            >
              Lock console now
            </Button>
          </div>
        </div>

        <div
          className="relative min-h-[240px] overflow-hidden rounded-[28px] lg:col-span-5"
          style={{
            backgroundColor: isDark ? '#1B221E' : '#E3E9E4',
            border: `1px solid ${theme.palette.divider}`,
          }}
        >
          <img
            src="/src/assets/images/pixel_hero_shield_1797613750714.jpg"
            alt="Minimalist matte sage Pixel hardware slab"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 text-white">
            <p className="text-xs font-medium text-white/80">
              Anti-disable enforcement
            </p>
            <p className="mt-1 text-lg font-semibold leading-snug">
              {state.antiTamper.deviceAdminLock && state.antiTamper.uninstallProtection
                ? 'Device Admin uninstall lock active'
                : 'Anti-disable lock needs review'}
            </p>
            <p className="mt-1 text-xs text-white/75">
              {state.antiTamper.pendingDisableUntil
                ? 'Cooling-off delay scheduled — open Shield to cancel.'
                : `${activeShields} of ${shieldFlags.length} hardware & OS shields enabled.`}
            </p>
          </div>
        </div>
      </section>

      {/* Default PIN Guidance Banner (non-blocking, disappears once changed) */}
      {state.credentials.isDefaultPin && (
        <div
          className="flex flex-col justify-between gap-4 rounded-2xl px-6 py-4 sm:flex-row sm:items-center"
          style={{
            backgroundColor: theme.palette.secondary.main,
            color: theme.palette.secondary.contrastText,
          }}
        >
          <div className="text-sm">
            <span className="font-semibold">Demo Master PIN active: </span>
            <span className="font-mono-data font-semibold">{DEFAULT_DEMO_PIN}</span>
            <span className="mx-2 opacity-60">·</span>
            <span>Default pattern draws a top-left → center → bottom-right L.</span>
          </div>
          <Button
            size="small"
            variant="contained"
            onClick={() => onNavigate('settings')}
            sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}
          >
            Set custom PIN
          </Button>
        </div>
      )}

      {/* 4-Column Computed Metric Strip */}
      <section
        className="grid grid-cols-2 divide-y rounded-[24px] sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        style={{
          backgroundColor: theme.palette.background.paper,
          border: `1px solid ${theme.palette.divider}`,
        }}
      >
        <div className="p-6">
          <p className="text-xs font-medium" style={{ color: theme.palette.text.secondary }}>
            Locked apps
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums">
            {lockedApps.length}
            <span className="ml-1 text-base font-medium" style={{ color: theme.palette.text.secondary }}>
              / {state.apps.length}
            </span>
          </p>
          <p className="mt-1 text-xs" style={{ color: theme.palette.text.secondary }}>
            Apps requiring verification
          </p>
        </div>

        <div className="p-6" style={{ borderColor: theme.palette.divider }}>
          <p className="text-xs font-medium" style={{ color: theme.palette.text.secondary }}>
            Anti-tamper shields
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums">
            {activeShields}
            <span className="ml-1 text-base font-medium" style={{ color: theme.palette.text.secondary }}>
              / {shieldFlags.length}
            </span>
          </p>
          <p className="mt-1 text-xs" style={{ color: theme.palette.text.secondary }}>
            Uninstall &amp; bypass rules
          </p>
        </div>

        <div className="p-6" style={{ borderColor: theme.palette.divider }}>
          <p className="text-xs font-medium" style={{ color: theme.palette.text.secondary }}>
            Readiness checks
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums">
            {completedChecks}
            <span className="ml-1 text-base font-medium" style={{ color: theme.palette.text.secondary }}>
              / {checklist.length}
            </span>
          </p>
          <p className="mt-1 text-xs" style={{ color: theme.palette.text.secondary }}>
            Recommended hardening items
          </p>
        </div>

        <div className="p-6" style={{ borderColor: theme.palette.divider }}>
          <p className="text-xs font-medium" style={{ color: theme.palette.text.secondary }}>
            Security alerts
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums">{alertCount}</p>
          <p className="mt-1 text-xs" style={{ color: theme.palette.text.secondary }}>
            Warnings &amp; blocked actions
          </p>
        </div>
      </section>

      {/* Main Content Split */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Readiness Checklist */}
        <div
          className="rounded-[28px] p-6 sm:p-7 lg:col-span-7"
          style={{
            backgroundColor: theme.palette.background.paper,
            border: `1px solid ${theme.palette.divider}`,
          }}
        >
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">Security checklist</h2>
              <p className="mt-1 text-sm" style={{ color: theme.palette.text.secondary }}>
                Complete each item to maximize resistance against unauthorized access.
              </p>
            </div>
            <span className="font-mono-data text-sm font-semibold tabular-nums">
              {readinessPct}%
            </span>
          </div>

          <LinearProgress
            variant="determinate"
            value={readinessPct}
            sx={{
              mt: 2.5,
              mb: 2.5,
              height: 6,
              borderRadius: 99,
              backgroundColor: isDark ? '#232B26' : '#E7ECE8',
            }}
          />

          <div className="divide-y" style={{ borderColor: theme.palette.divider }}>
            {checklist.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.target)}
                className="flex w-full items-center justify-between gap-4 py-3.5 text-left transition-opacity hover:opacity-80"
                style={{ borderColor: theme.palette.divider }}
              >
                <div className="flex items-start gap-3">
                  {item.done ? (
                    <CheckCircleRoundedIcon
                      sx={{ fontSize: 20, mt: 0.2, color: theme.palette.primary.main }}
                    />
                  ) : (
                    <RadioButtonUncheckedRoundedIcon
                      sx={{ fontSize: 20, mt: 0.2, color: theme.palette.text.secondary }}
                    />
                  )}
                  <div>
                    <p className="text-sm font-medium">{item.label}</p>
                    <p className="mt-0.5 text-xs" style={{ color: theme.palette.text.secondary }}>
                      {item.hint}
                    </p>
                  </div>
                </div>
                <ArrowForwardRoundedIcon
                  sx={{ fontSize: 16, flexShrink: 0, color: theme.palette.text.secondary }}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Quick App Launcher Preview */}
        <div
          className="flex flex-col rounded-[28px] p-6 sm:p-7 lg:col-span-5"
          style={{
            backgroundColor: theme.palette.background.paper,
            border: `1px solid ${theme.palette.divider}`,
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Quick launch test</h2>
              <p className="mt-1 text-sm" style={{ color: theme.palette.text.secondary }}>
                Tap any locked app to test its exact unlock prompt.
              </p>
            </div>
            <Button size="small" onClick={() => onNavigate('apps')}>
              All apps
            </Button>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-3">
            {lockedApps.slice(0, 9).map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => onTestAppLock(app)}
                className="flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-2xl p-2.5 text-center transition-transform duration-150 hover:-translate-y-0.5 active:scale-95"
                style={{
                  backgroundColor: isDark ? '#1E2521' : '#F3F6F2',
                }}
              >
                <AppIconBadge iconKey={app.iconKey} color={app.accentColor} size={42} />
                <span className="max-w-full truncate text-xs font-medium">{app.name}</span>
              </button>
            ))}
          </div>

          <div
            className="mt-auto pt-6"
          >
            <div
              className="flex items-center justify-between border-t pt-4 text-xs"
              style={{ borderColor: theme.palette.divider, color: theme.palette.text.secondary }}
            >
              <span>Recent event</span>
              <button
                type="button"
                onClick={() => onNavigate('logs')}
                className="font-semibold hover:underline"
                style={{ color: theme.palette.primary.main }}
              >
                View audit log
              </button>
            </div>
            {state.events[0] && (
              <div className="mt-2">
                <p className="text-sm font-medium">{state.events[0].title}</p>
                <p className="mt-0.5 text-xs" style={{ color: theme.palette.text.secondary }}>
                  {state.events[0].timestamp}
                  {state.events[0].appName ? ` · ${state.events[0].appName}` : ''}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
