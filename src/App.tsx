import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  CssBaseline,
  Snackbar,
  ThemeProvider,
  useMediaQuery,
} from '@mui/material';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import AppsRoundedIcon from '@mui/icons-material/AppsRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import { usePixelLockStore } from './hooks/usePixelLockStore';
import { buildPixelMuiTheme, PIXEL_PALETTES } from './theme/pixelTheme';
import type { LockPromptRequest, NavSection, ProtectedApp } from './types/security';
import { DISGUISE_OPTIONS } from './data/defaultData';
import { BrandDisguiseMark } from './components/AppIconBadge';
import { LockScreenOverlay } from './components/LockScreenOverlay';
import { OverviewView } from './views/OverviewView';
import { AppsView } from './views/AppsView';
import { ShieldView } from './views/ShieldView';
import { LogsVaultView } from './views/LogsVaultView';
import { SettingsView } from './views/SettingsView';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof DashboardRoundedIcon;
}> = [
  { id: 'overview', label: 'Overview', icon: DashboardRoundedIcon },
  { id: 'apps', label: 'Apps', icon: AppsRoundedIcon },
  { id: 'shield', label: 'Shield', icon: ShieldRoundedIcon },
  { id: 'logs', label: 'Vault', icon: ReceiptLongRoundedIcon },
  { id: 'settings', label: 'Settings', icon: SettingsRoundedIcon },
];

export default function App() {
  const store = usePixelLockStore();
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');

  const [section, setSection] = useState<NavSection>('overview');
  const [lockRequest, setLockRequest] = useState<LockPromptRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const isDark = useMemo(() => {
    const mode = store.state?.themeMode ?? 'light';
    if (mode === 'system') return prefersDark;
    return mode === 'dark';
  }, [store.state?.themeMode, prefersDark]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const theme = useMemo(
    () => buildPixelMuiTheme(store.state?.palette ?? 'hazel', isDark),
    [store.state?.palette, isDark]
  );

  // Sync browser tab title when stealth disguise changes
  const activeDisguise = store.state?.privacy.disguise ?? 'default';
  const disguiseMeta = useMemo(
    () => DISGUISE_OPTIONS.find((d) => d.id === activeDisguise) ?? DISGUISE_OPTIONS[0],
    [activeDisguise]
  );

  useEffect(() => {
    document.title = disguiseMeta.appLabel;
  }, [disguiseMeta.appLabel]);

  // If console is locked, always show the lock overlay
  const activeLockRequest: LockPromptRequest | null = useMemo(() => {
    if (lockRequest) return lockRequest;
    if (store.state?.consoleLocked) {
      return {
        reason: 'console_unlock',
        title: `${disguiseMeta.appLabel} locked`,
        subtitle: 'Authenticate to return to your security dashboard.',
      };
    }
    return null;
  }, [lockRequest, store.state?.consoleLocked, disguiseMeta.appLabel]);

  if (store.initializing || !store.state) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <div className="flex min-h-screen items-center justify-center p-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <LockRoundedIcon sx={{ fontSize: 36, color: theme.palette.primary.main }} />
            <p className="text-sm font-medium" style={{ color: theme.palette.text.secondary }}>
              Initializing Pixel App Lock…
            </p>
          </div>
        </div>
      </ThemeProvider>
    );
  }

  const state = store.state;
  const tokens = isDark
    ? PIXEL_PALETTES[state.palette].dark
    : PIXEL_PALETTES[state.palette].light;

  const openTestAppLock = (app: ProtectedApp) => {
    setLockRequest({
      app,
      reason: 'test',
      title: `Unlock ${app.name}`,
      subtitle: app.hideNotifications
        ? 'Protected app · Notification previews hidden'
        : `Protected app · Re-locks ${app.relockDelay.replace('_', ' ')}`,
      allowFakeCrash: true,
      onSuccess: (isDecoy) => {
        if (isDecoy) {
          setToast(`Decoy PIN used — sanitized ${app.name} session opened.`);
        } else {
          setToast(`${app.name} unlocked.`);
        }
      },
    });
  };

  const openGeneralTestLock = () => {
    setLockRequest({
      reason: 'test',
      title: 'Pixel App Lock',
      subtitle: 'Try PIN, pattern drawing, biometric hold, or recovery key.',
      allowFakeCrash: false,
      onSuccess: (isDecoy) => {
        setToast(isDecoy ? 'Decoy session triggered.' : 'Verification succeeded.');
      },
    });
  };

  // Decoy / Duress session sanitized UI
  if (state.decoySessionActive) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <div className="mx-auto flex min-h-screen max-w-2xl flex-col justify-between px-6 py-12">
          <div>
            <p className="text-xs font-medium" style={{ color: theme.palette.text.secondary }}>
              {disguiseMeta.appLabel}
            </p>
            <h1 className="mt-2 text-3xl font-bold">No locked apps</h1>
            <p className="mt-3 text-sm leading-relaxed" style={{ color: theme.palette.text.secondary }}>
              This device profile currently has no protected apps or vault items configured.
            </p>
          </div>
          <div className="flex items-center justify-between border-t pt-6" style={{ borderColor: theme.palette.divider }}>
            <span className="text-xs" style={{ color: theme.palette.text.secondary }}>
              Duress decoy session active
            </span>
            <Button
              size="small"
              onClick={() =>
                setLockRequest({
                  reason: 'verify_pin',
                  title: 'Exit decoy mode',
                  subtitle: 'Enter your Master PIN to restore the real dashboard.',
                  onSuccess: (isDecoy) => {
                    if (!isDecoy) {
                      store.exitDecoySession();
                      setToast('Master session restored.');
                    }
                  },
                })
              }
            >
              Switch profile
            </Button>
          </div>
        </div>
        <LockScreenOverlay
          request={activeLockRequest}
          privacy={state.privacy}
          pinLength={state.credentials.pinLength}
          failedStreak={state.failedStreak}
          lockoutUntil={state.lockoutUntil}
          onClose={() => setLockRequest(null)}
          onVerifyPin={(pin, appName) => store.verifyPinAttempt(pin, { appName })}
          onVerifyPattern={(nodes, appName) => store.verifyPatternAttempt(nodes, appName)}
          onVerifyRecovery={store.verifyRecoveryKey}
          onBiometricSuccess={(method, appName) => {
            store.appendEvent({
              type: 'unlocked',
              title: appName ? `${appName} unlocked` : 'Biometric verified',
              detail: `Authenticated via simulated ${method === 'fingerprint' ? 'ultrasonic fingerprint' : 'Face Unlock'}.`,
              appName,
              severity: 'info',
            });
          }}
        />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <div className="flex min-h-screen w-full" style={{ backgroundColor: tokens.bg, color: tokens.text }}>
        {/* Desktop Material 3 Navigation Rail */}
        <aside
          className="sticky top-0 hidden h-screen w-[88px] shrink-0 flex-col items-center justify-between border-r py-5 lg:flex"
          style={{
            backgroundColor: tokens.surface,
            borderColor: tokens.border,
          }}
          aria-label="Primary navigation"
        >
          <button
            type="button"
            onClick={() => setSection('overview')}
            className="flex flex-col items-center gap-1"
            aria-label={disguiseMeta.appLabel}
          >
            <BrandDisguiseMark
              disguise={state.privacy.disguise}
              size={40}
              bgColor={tokens.primary}
              fgColor={tokens.onPrimary}
            />
          </button>

          <nav className="flex flex-col items-center gap-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className="group flex w-16 flex-col items-center gap-1"
                  aria-current={active ? 'page' : undefined}
                >
                  <div
                    className="flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-150"
                    style={{
                      backgroundColor: active ? tokens.primaryContainer : 'transparent',
                      color: active ? tokens.onPrimaryContainer : tokens.textMuted,
                    }}
                  >
                    <Icon sx={{ fontSize: 21 }} />
                  </div>
                  <span
                    className="text-[11px] font-semibold whitespace-nowrap"
                    style={{ color: active ? tokens.text : tokens.textMuted }}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="h-8" aria-hidden="true" />
        </aside>

        {/* Main Shell */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Compact Top Bar (strict 3-zone contract) */}
          <header
            className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b px-4 sm:px-6 lg:h-16 lg:px-10"
            style={{
              backgroundColor: isDark ? 'rgba(14, 18, 16, 0.88)' : 'rgba(246, 248, 245, 0.88)',
              backdropFilter: 'blur(12px)',
              borderColor: tokens.border,
            }}
          >
            <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
              <BrandDisguiseMark
                disguise={state.privacy.disguise}
                size={30}
                bgColor={tokens.primary}
                fgColor={tokens.onPrimary}
              />
              <span className="font-display truncate text-base font-bold whitespace-nowrap shrink-0">
                {disguiseMeta.appLabel}
              </span>
            </div>

            <span className="hidden font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 lg:block">
              {disguiseMeta.appLabel}
            </span>

            <nav className="hidden items-center gap-6 md:flex lg:hidden">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className="text-sm font-medium whitespace-nowrap shrink-0 transition-opacity hover:opacity-100"
                  style={{
                    color: section === item.id ? tokens.primary : tokens.textMuted,
                  }}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <Button
              variant="contained"
              size="small"
              startIcon={<LockRoundedIcon sx={{ fontSize: 16 }} />}
              onClick={openGeneralTestLock}
            >
              Test lock
            </Button>
          </header>

          {/* Active View Canvas */}
          <main className="flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">
            {section === 'overview' && (
              <OverviewView
                state={state}
                checklist={store.checklist}
                onNavigate={setSection}
                onTestAppLock={openTestAppLock}
                onOpenGeneralTest={openGeneralTestLock}
                onLockConsole={() => store.lockConsoleNow()}
              />
            )}

            {section === 'apps' && (
              <AppsView
                apps={state.apps}
                onToggleLock={store.toggleAppLock}
                onUpdateApp={store.updateAppConfig}
                onApplyPreset={store.applyLockPreset}
                onTestAppLock={openTestAppLock}
              />
            )}

            {section === 'shield' && (
              <ShieldView
                antiTamper={state.antiTamper}
                onUpdateAntiTamper={store.updateAntiTamper}
                onRequestVerification={(req) => setLockRequest(req)}
                onLogEvent={store.appendEvent}
                onScheduleCoolingOff={store.scheduleCoolingOff}
                onCancelCoolingOff={store.cancelCoolingOff}
                onTriggerSimulatedLockout={store.triggerSimulatedLockout}
                onNotify={(msg) => setToast(msg)}
              />
            )}

            {section === 'logs' && (
              <LogsVaultView
                events={state.events}
                vaultItems={state.vaultItems}
                intruderEnabled={state.privacy.intruderSelfieEnabled}
                onRequestVerification={(req) => setLockRequest(req)}
                onClearEvents={store.clearEvents}
                onLogIntruderSnapshot={(dataUrl) => {
                  store.appendEvent({
                    type: 'intruder_captured',
                    title: 'Intruder selfie test snapshot',
                    detail: 'Front camera frame captured locally and attached to audit log.',
                    appName: 'Pixel App Lock',
                    severity: 'critical',
                    snapshotDataUrl: dataUrl,
                  });
                }}
                onAddVaultItem={store.addVaultItem}
                onDecryptVaultItem={store.decryptVaultItem}
                onDeleteVaultItem={store.deleteVaultItem}
                onNotify={(msg) => setToast(msg)}
              />
            )}

            {section === 'settings' && (
              <SettingsView
                state={state}
                recoveryPreview={store.recoveryPreview}
                onUpdatePrivacy={store.updatePrivacy}
                onSetDisguise={store.setDisguise}
                onSetPalette={store.setPalette}
                onSetThemeMode={store.setThemeMode}
                onSetDeviceModel={store.setDeviceModel}
                onUpdateMasterPin={store.updateMasterPin}
                onUpdateDecoyPin={store.updateDecoyPin}
                onUpdatePattern={store.updatePattern}
                onRotateRecoveryKey={store.rotateRecoveryKey}
                onMarkRecoveryBackedUp={store.markRecoveryBackedUp}
                onAddWifi={store.addTrustedWifi}
                onToggleWifi={store.toggleTrustedWifi}
                onRemoveWifi={store.removeTrustedWifi}
                onToggleBluetooth={store.toggleTrustedBluetooth}
                onToggleSchedule={store.toggleSchedule}
                onAddSchedule={store.addSchedule}
                onRemoveSchedule={store.removeSchedule}
                onRequestVerification={(req) => setLockRequest(req)}
                onNotify={(msg) => setToast(msg)}
              />
            )}
          </main>
        </div>

        {/* Mobile Bottom Navigation Bar (compact h-16, stays under 15% viewport height with h-14 header) */}
        <nav
          className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 items-center border-t lg:hidden"
          style={{
            backgroundColor: isDark ? 'rgba(22, 27, 24, 0.94)' : 'rgba(255, 255, 255, 0.94)',
            backdropFilter: 'blur(12px)',
            borderColor: tokens.border,
          }}
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className="flex min-h-[48px] flex-col items-center justify-center gap-0.5"
                aria-current={active ? 'page' : undefined}
              >
                <div
                  className="flex h-7 w-12 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: active ? tokens.primaryContainer : 'transparent',
                    color: active ? tokens.onPrimaryContainer : tokens.textMuted,
                  }}
                >
                  <Icon sx={{ fontSize: 19 }} />
                </div>
                <span
                  className="text-[10px] font-semibold"
                  style={{ color: active ? tokens.text : tokens.textMuted }}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Full-Screen Interactive Lock Prompt Overlay */}
      <LockScreenOverlay
        request={activeLockRequest}
        privacy={state.privacy}
        pinLength={state.credentials.pinLength}
        failedStreak={state.failedStreak}
        lockoutUntil={state.lockoutUntil}
        onClose={() => setLockRequest(null)}
        onVerifyPin={(pin, appName) => store.verifyPinAttempt(pin, { appName })}
        onVerifyPattern={(nodes, appName) => store.verifyPatternAttempt(nodes, appName)}
        onVerifyRecovery={store.verifyRecoveryKey}
        onBiometricSuccess={(method, appName) => {
          store.appendEvent({
            type: 'unlocked',
            title: appName ? `${appName} unlocked` : 'Biometric verified',
            detail: `Authenticated via simulated ${method === 'fingerprint' ? 'ultrasonic fingerprint' : 'Face Unlock'}.`,
            appName,
            severity: 'info',
          });
        }}
      />

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3200}
        onClose={() => setToast(null)}
        message={toast}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{ mb: { xs: 8, lg: 2 } }}
      />
    </ThemeProvider>
  );
}
