import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Slider,
  Switch,
  TextField,
  useTheme,
} from '@mui/material';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import type {
  AuthMethod,
  DisguiseId,
  LockPromptRequest,
  LockSchedule,
  PixelLockState,
  PixelPaletteId,
  PrivacyConfig,
  ThemeMode,
} from '../types/security';
import { DISGUISE_OPTIONS, PIXEL_MODELS } from '../data/defaultData';
import { PIXEL_PALETTES } from '../theme/pixelTheme';
import { PatternPad } from '../components/PatternPad';
import { BrandDisguiseMark } from '../components/AppIconBadge';
import { shortDigestPreview } from '../utils/crypto';

interface SettingsViewProps {
  state: PixelLockState;
  recoveryPreview: string | null;
  onUpdatePrivacy: (patch: Partial<PrivacyConfig>) => void;
  onSetDisguise: (disguise: DisguiseId) => void;
  onSetPalette: (palette: PixelPaletteId) => void;
  onSetThemeMode: (mode: ThemeMode) => void;
  onSetDeviceModel: (model: string) => void;
  onUpdateMasterPin: (pin: string) => Promise<void>;
  onUpdateDecoyPin: (pin: string | null) => Promise<void>;
  onUpdatePattern: (nodes: number[]) => Promise<void>;
  onRotateRecoveryKey: () => Promise<string>;
  onMarkRecoveryBackedUp: () => void;
  onAddWifi: (ssid: string) => void;
  onToggleWifi: (id: string) => void;
  onRemoveWifi: (id: string) => void;
  onToggleBluetooth: (id: string) => void;
  onToggleSchedule: (id: string) => void;
  onAddSchedule: (sched: Omit<LockSchedule, 'id'>) => void;
  onRemoveSchedule: (id: string) => void;
  onRequestVerification: (req: LockPromptRequest) => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  state,
  recoveryPreview,
  onUpdatePrivacy,
  onSetDisguise,
  onSetPalette,
  onSetThemeMode,
  onSetDeviceModel,
  onUpdateMasterPin,
  onUpdateDecoyPin,
  onUpdatePattern,
  onRotateRecoveryKey,
  onMarkRecoveryBackedUp,
  onAddWifi,
  onToggleWifi,
  onRemoveWifi,
  onToggleBluetooth,
  onToggleSchedule,
  onAddSchedule,
  onRemoveSchedule,
  onRequestVerification,
  onNotify,
}: SettingsViewProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [pinDialogOpen, setPinDialogOpen] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');

  const [decoyDialogOpen, setDecoyDialogOpen] = useState(false);
  const [decoyPin, setDecoyPin] = useState('');
  const [decoyError, setDecoyError] = useState('');

  const [patternDialogOpen, setPatternDialogOpen] = useState(false);
  const [wifiInput, setWifiInput] = useState('');

  const [scheduleLabel, setScheduleLabel] = useState('');
  const [scheduleStart, setScheduleStart] = useState('22:00');
  const [scheduleEnd, setScheduleEnd] = useState('07:00');

  const handleSaveMasterPin = async () => {
    if (!/^\d+$/.test(newPin) || ![4, 6, 8].includes(newPin.length)) {
      setPinError('Enter 4, 6, or 8 digits.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('PIN entries do not match.');
      return;
    }
    await onUpdateMasterPin(newPin);
    setNewPin('');
    setConfirmPin('');
    setPinError('');
    setPinDialogOpen(false);
    onNotify(`Master PIN updated (${newPin.length} digits, PBKDF2-SHA256 salted).`);
  };

  const handleSaveDecoyPin = async () => {
    if (!/^\d+$/.test(decoyPin) || decoyPin.length !== state.credentials.pinLength) {
      setDecoyError(`Must match your Master PIN length (${state.credentials.pinLength} digits).`);
      return;
    }
    await onUpdateDecoyPin(decoyPin);
    setDecoyPin('');
    setDecoyError('');
    setDecoyDialogOpen(false);
    onNotify('Duress decoy PIN saved.');
  };

  const handleCopyRecovery = async () => {
    if (!recoveryPreview) return;
    try {
      await navigator.clipboard.writeText(recoveryPreview);
      onMarkRecoveryBackedUp();
      onNotify('Emergency recovery key copied and marked backed up.');
    } catch {
      onNotify('Unable to copy automatically.');
    }
  };

  const handleRotateRecovery = () => {
    onRequestVerification({
      reason: 'verify_pin',
      title: 'Rotate recovery key?',
      subtitle: 'Verify your Master PIN to issue a new emergency recovery code.',
      onSuccess: async () => {
        await onRotateRecoveryKey();
        onNotify('New 16-character emergency recovery key generated.');
      },
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings &amp; customization</h1>
        <p className="mt-1 text-sm" style={{ color: theme.palette.text.secondary }}>
          Manage credentials, anti-spy controls, trusted proximity rules, stealth icon disguises,
          and Material You palettes.
        </p>
      </div>

      {/* Credentials Section */}
      <section
        className="rounded-[28px] p-6 sm:p-7"
        style={{
          backgroundColor: theme.palette.background.paper,
          border: `1px solid ${theme.palette.divider}`,
        }}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-xl font-semibold">Credentials &amp; recovery</h2>
            <p className="mt-1 text-sm" style={{ color: theme.palette.text.secondary }}>
              Stored locally as salted PBKDF2-SHA256 digests · Digest preview:{' '}
              <span className="font-mono-data">{shortDigestPreview(state.credentials.pinHash)}</span>
            </p>
          </div>
          <FormControl size="small" sx={{ minWidth: 190 }}>
            <InputLabel>Default unlock method</InputLabel>
            <Select
              label="Default unlock method"
              value={state.privacy.activeAuthMethod}
              onChange={(e) =>
                onUpdatePrivacy({ activeAuthMethod: e.target.value as AuthMethod })
              }
            >
              <MenuItem value="pin">PIN keypad</MenuItem>
              <MenuItem value="pattern">Pattern grid</MenuItem>
              <MenuItem value="biometric">Biometric (Class 3)</MenuItem>
            </Select>
          </FormControl>
        </div>

        <div className="mt-5 divide-y" style={{ borderColor: theme.palette.divider }}>
          <div className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold">Master PIN</p>
              <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
                {state.credentials.isDefaultPin
                  ? 'Currently using demo default PIN (2580).'
                  : `${state.credentials.pinLength}-digit custom credential active.`}
              </p>
            </div>
            <Button variant="outlined" onClick={() => setPinDialogOpen(true)}>
              Change PIN
            </Button>
          </div>

          <div className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold">Unlock pattern</p>
              <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
                3×3 touch pattern stored with an independent cryptographic salt.
              </p>
            </div>
            <Button variant="outlined" onClick={() => setPatternDialogOpen(true)}>
              Draw new pattern
            </Button>
          </div>

          <div className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold">Decoy / duress PIN</p>
              <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
                {state.credentials.decoyPinHash
                  ? 'Active. Entering this PIN opens a clean, sanitized workspace.'
                  : 'Not set. Optionally create an alternate PIN for coercion scenarios.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {state.credentials.decoyPinHash && (
                <Button
                  color="error"
                  size="small"
                  onClick={() => {
                    void onUpdateDecoyPin(null);
                    onNotify('Decoy PIN removed.');
                  }}
                >
                  Remove
                </Button>
              )}
              <Button variant="outlined" onClick={() => setDecoyDialogOpen(true)}>
                {state.credentials.decoyPinHash ? 'Update decoy' : 'Set decoy PIN'}
              </Button>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold">Emergency recovery key</p>
              <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
                Required to disable critical Device Admin shields.
                {recoveryPreview ? (
                  <>
                    {' '}Current code:{' '}
                    <span className="font-mono-data font-semibold">{recoveryPreview}</span>
                  </>
                ) : (
                  ' Key is hashed locally — rotate below to display a new code.'
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {recoveryPreview && (
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<ContentCopyRoundedIcon sx={{ fontSize: 16 }} />}
                  onClick={() => void handleCopyRecovery()}
                >
                  Copy &amp; mark saved
                </Button>
              )}
              <Button variant="outlined" size="small" onClick={handleRotateRecovery}>
                Rotate key
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Anti-Spy & Biometrics + Material You Theme */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          className="rounded-[28px] p-6 sm:p-7 lg:col-span-7"
          style={{
            backgroundColor: theme.palette.background.paper,
            border: `1px solid ${theme.palette.divider}`,
          }}
        >
          <h2 className="text-xl font-semibold">Anti-spy &amp; biometric privacy</h2>
          <div className="mt-4 divide-y" style={{ borderColor: theme.palette.divider }}>
            {[
              {
                key: 'biometricEnabled' as const,
                title: 'Under-display ultrasonic fingerprint',
                desc: 'Use Pixel Class 3 biometric prompt as a fast unlock option.',
              },
              {
                key: 'faceUnlockEnabled' as const,
                title: 'Class 3 Face Unlock',
                desc: 'Allows Pixel front-sensor face verification inside lock prompt.',
              },
              {
                key: 'scrambledKeypad' as const,
                title: 'Scrambled keypad digits',
                desc: 'Randomizes button positions each time to defeat shoulder-surfing.',
              },
              {
                key: 'invisiblePattern' as const,
                title: 'Invisible pattern trail',
                desc: 'Hides connecting lines and active nodes while drawing your pattern.',
              },
              {
                key: 'hidePinFeedback' as const,
                title: 'Hide PIN dot feedback',
                desc: 'Prevents observers from counting how many digits you entered.',
              },
              {
                key: 'preventScreenshots' as const,
                title: 'Block screenshots & Recents (FLAG_SECURE)',
                desc: 'Blanks sensitive app thumbnails and blocks screen capture.',
              },
              {
                key: 'fakeCrashGlobal' as const,
                title: 'Global fake crash cover',
                desc: 'Covers every locked app with a simulated crash dialog by default.',
              },
              {
                key: 'intruderSelfieEnabled' as const,
                title: 'Intruder capture alerts',
                desc: 'Automatically logs alerts when wrong attempts cross your threshold.',
              },
            ].map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-4 py-3.5"
                style={{ borderColor: theme.palette.divider }}
              >
                <div className="pr-3">
                  <p className="text-sm font-medium">{row.title}</p>
                  <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
                    {row.desc}
                  </p>
                </div>
                <Switch
                  checked={state.privacy[row.key]}
                  onChange={(e) => onUpdatePrivacy({ [row.key]: e.target.checked })}
                />
              </div>
            ))}

            <div className="pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">Intruder alert threshold</span>
                <span className="font-mono-data font-semibold">
                  {state.privacy.intruderThreshold} failed attempts
                </span>
              </div>
              <Slider
                value={state.privacy.intruderThreshold}
                min={2}
                max={6}
                step={1}
                marks
                onChange={(_, val) =>
                  onUpdatePrivacy({ intruderThreshold: val as number })
                }
                sx={{ mt: 1 }}
              />
            </div>
          </div>
        </section>

        {/* Material You Dynamic Theme & Pixel Hardware Profile */}
        <section
          className="flex flex-col gap-6 rounded-[28px] p-6 sm:p-7 lg:col-span-5"
          style={{
            backgroundColor: theme.palette.background.paper,
            border: `1px solid ${theme.palette.divider}`,
          }}
        >
          <div>
            <h2 className="text-xl font-semibold">Material You appearance</h2>
            <p className="mt-1 text-sm" style={{ color: theme.palette.text.secondary }}>
              Select a Pixel wallpaper palette and display polarity.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {(Object.keys(PIXEL_PALETTES) as PixelPaletteId[]).map((pid) => {
                const pal = PIXEL_PALETTES[pid];
                const active = state.palette === pid;
                const swatch = isDark ? pal.dark.primary : pal.light.primary;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => onSetPalette(pid)}
                    className="flex items-center gap-3 rounded-2xl p-3 text-left transition-transform active:scale-[0.98]"
                    style={{
                      backgroundColor: active
                        ? theme.palette.secondary.main
                        : isDark
                          ? '#1E2521'
                          : '#EFF3EE',
                      border: `1.5px solid ${active ? swatch : 'transparent'}`,
                    }}
                  >
                    <span
                      className="h-6 w-6 shrink-0 rounded-full"
                      style={{ backgroundColor: swatch }}
                    />
                    <span className="truncate text-sm font-semibold">{pal.label}</span>
                  </button>
                );
              })}
            </div>

            <div
              className="mt-4 inline-flex w-full rounded-full p-1"
              style={{ backgroundColor: isDark ? '#1E2521' : '#EFF3EE' }}
            >
              {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onSetThemeMode(mode)}
                  className="flex-1 rounded-full py-2 text-xs font-semibold capitalize transition-colors"
                  style={{
                    backgroundColor:
                      state.themeMode === mode ? theme.palette.background.paper : 'transparent',
                    color: theme.palette.text.primary,
                  }}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t pt-5" style={{ borderColor: theme.palette.divider }}>
            <FormControl fullWidth size="small">
              <InputLabel>Pixel hardware profile</InputLabel>
              <Select
                label="Pixel hardware profile"
                value={state.deviceModel}
                onChange={(e) => onSetDeviceModel(e.target.value)}
              >
                {PIXEL_MODELS.map((model) => (
                  <MenuItem key={model} value={model}>
                    {model}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </div>

          {/* Stealth Launcher Disguise */}
          <div className="border-t pt-5" style={{ borderColor: theme.palette.divider }}>
            <h3 className="text-base font-semibold">Stealth launcher disguise</h3>
            <p className="mt-0.5 text-xs" style={{ color: theme.palette.text.secondary }}>
              Replaces the visible app title and emblem immediately.
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {DISGUISE_OPTIONS.map((opt) => {
                const active = state.privacy.disguise === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onSetDisguise(opt.id);
                      onNotify(`Launcher disguise set to ${opt.appLabel}.`);
                    }}
                    className="flex items-center gap-3 rounded-2xl p-2.5 text-left transition-colors"
                    style={{
                      backgroundColor: active
                        ? theme.palette.secondary.main
                        : isDark
                          ? '#1E2521'
                          : '#F3F6F2',
                    }}
                  >
                    <BrandDisguiseMark
                      disguise={opt.id}
                      size={34}
                      bgColor={theme.palette.primary.main}
                      fgColor={theme.palette.primary.contrastText}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{opt.appLabel}</p>
                      <p className="truncate text-xs" style={{ color: theme.palette.text.secondary }}>
                        {opt.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Trusted Networks, Bluetooth & Schedules */}
      <section
        className="grid grid-cols-1 gap-6 rounded-[28px] p-6 sm:p-7 lg:grid-cols-3"
        style={{
          backgroundColor: theme.palette.background.paper,
          border: `1px solid ${theme.palette.divider}`,
        }}
      >
        {/* Trusted Wi-Fi */}
        <div className="flex flex-col gap-3">
          <h3 className="text-lg font-semibold">Trusted Wi-Fi</h3>
          <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
            Relax re-lock timers for non-strict apps on trusted networks.
          </p>
          <div className="flex gap-2">
            <TextField
              size="small"
              placeholder="Network SSID"
              value={wifiInput}
              onChange={(e) => setWifiInput(e.target.value)}
              fullWidth
            />
            <Button
              variant="contained"
              size="small"
              onClick={() => {
                if (!wifiInput.trim()) return;
                onAddWifi(wifiInput);
                setWifiInput('');
                onNotify('Trusted Wi-Fi added.');
              }}
            >
              Add
            </Button>
          </div>
          <div className="divide-y" style={{ borderColor: theme.palette.divider }}>
            {state.trustedWifi.map((wifi) => (
              <div key={wifi.id} className="flex items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{wifi.ssid}</p>
                  <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
                    {wifi.addedAt}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Switch checked={wifi.enabled} onChange={() => onToggleWifi(wifi.id)} />
                  <IconButton size="small" onClick={() => onRemoveWifi(wifi.id)}>
                    <DeleteOutlineRoundedIcon fontSize="small" />
                  </IconButton>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Trusted Bluetooth */}
        <div className="flex flex-col gap-3">
          <h3 className="text-lg font-semibold">Trusted Pixel devices</h3>
          <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
            Proximity rules paired with Pixel Watch or Pixel Buds.
          </p>
          <div className="mt-1 divide-y" style={{ borderColor: theme.palette.divider }}>
            {state.trustedBluetooth.map((bt) => (
              <div key={bt.id} className="flex items-center justify-between gap-2 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{bt.name}</p>
                  <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
                    {bt.deviceClass} · {bt.addedAt}
                  </p>
                </div>
                <Switch checked={bt.enabled} onChange={() => onToggleBluetooth(bt.id)} />
              </div>
            ))}
          </div>
        </div>

        {/* Time Schedules */}
        <div className="flex flex-col gap-3">
          <h3 className="text-lg font-semibold">Lock schedules</h3>
          <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
            Enforce stricter rules automatically during set hours.
          </p>
          <div className="flex flex-col gap-2">
            <TextField
              size="small"
              placeholder="Schedule label"
              value={scheduleLabel}
              onChange={(e) => setScheduleLabel(e.target.value)}
            />
            <div className="flex gap-2">
              <TextField
                size="small"
                type="time"
                value={scheduleStart}
                onChange={(e) => setScheduleStart(e.target.value)}
                fullWidth
              />
              <TextField
                size="small"
                type="time"
                value={scheduleEnd}
                onChange={(e) => setScheduleEnd(e.target.value)}
                fullWidth
              />
              <IconButton
                color="primary"
                aria-label="Add schedule"
                onClick={() => {
                  if (!scheduleLabel.trim()) return;
                  onAddSchedule({
                    label: scheduleLabel.trim(),
                    startTime: scheduleStart,
                    endTime: scheduleEnd,
                    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
                    mode: 'strict',
                    enabled: true,
                  });
                  setScheduleLabel('');
                  onNotify('Lock schedule added.');
                }}
              >
                <AddRoundedIcon />
              </IconButton>
            </div>
          </div>
          <div className="divide-y" style={{ borderColor: theme.palette.divider }}>
            {state.schedules.map((sched) => (
              <div key={sched.id} className="flex items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{sched.label}</p>
                  <p className="font-mono-data text-xs" style={{ color: theme.palette.text.secondary }}>
                    {sched.startTime} – {sched.endTime}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Switch checked={sched.enabled} onChange={() => onToggleSchedule(sched.id)} />
                  <IconButton size="small" onClick={() => onRemoveSchedule(sched.id)}>
                    <DeleteOutlineRoundedIcon fontSize="small" />
                  </IconButton>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Master PIN Change Dialog */}
      <Dialog open={pinDialogOpen} onClose={() => setPinDialogOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Update Master PIN</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <TextField
            label="New PIN (4, 6, or 8 digits)"
            type="password"
            slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 8 } }}
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
            fullWidth
            autoFocus
          />
          <TextField
            label="Confirm new PIN"
            type="password"
            slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 8 } }}
            value={confirmPin}
            onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
            fullWidth
            error={Boolean(pinError)}
            helperText={pinError}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setPinDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => void handleSaveMasterPin()}>
            Save PIN
          </Button>
        </DialogActions>
      </Dialog>

      {/* Decoy PIN Dialog */}
      <Dialog open={decoyDialogOpen} onClose={() => setDecoyDialogOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Set decoy duress PIN</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <p className="mb-3 text-xs" style={{ color: theme.palette.text.secondary }}>
            Must be {state.credentials.pinLength} digits to match your Master PIN length.
          </p>
          <TextField
            label="Decoy PIN"
            type="password"
            slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: state.credentials.pinLength } }}
            value={decoyPin}
            onChange={(e) => setDecoyPin(e.target.value.replace(/\D/g, ''))}
            fullWidth
            error={Boolean(decoyError)}
            helperText={decoyError}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setDecoyDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => void handleSaveDecoyPin()}>
            Save decoy
          </Button>
        </DialogActions>
      </Dialog>

      {/* Pattern Setup Dialog */}
      <Dialog
        open={patternDialogOpen}
        onClose={() => setPatternDialogOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Draw new unlock pattern</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', pt: 1 }}>
          <PatternPad
            size={3}
            primaryColor={theme.palette.primary.main}
            errorColor={theme.palette.error.main}
            dotBaseColor={isDark ? '#546058' : '#A9B2AC'}
            onComplete={async (nodes) => {
              await onUpdatePattern(nodes);
              setPatternDialogOpen(false);
              onNotify(`New ${nodes.length}-node pattern saved.`);
            }}
          />
          <p className="mt-2 text-xs" style={{ color: theme.palette.text.secondary }}>
            Connect at least 4 nodes to save immediately.
          </p>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setPatternDialogOpen(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
