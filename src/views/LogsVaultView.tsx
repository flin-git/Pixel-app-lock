import { useState, useRef } from 'react';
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
  TextField,
  useTheme,
} from '@mui/material';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';
import PhotoCameraRoundedIcon from '@mui/icons-material/PhotoCameraRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import type {
  EncryptedVaultItem,
  LockPromptRequest,
  SecurityEvent,
} from '../types/security';

interface LogsVaultViewProps {
  events: SecurityEvent[];
  vaultItems: EncryptedVaultItem[];
  intruderEnabled: boolean;
  onRequestVerification: (req: LockPromptRequest) => void;
  onClearEvents: () => void;
  onLogIntruderSnapshot: (dataUrl: string) => void;
  onAddVaultItem: (title: string, content: string, category: EncryptedVaultItem['category']) => Promise<void>;
  onDecryptVaultItem: (item: EncryptedVaultItem) => Promise<string>;
  onDeleteVaultItem: (id: string) => void;
  onNotify: (msg: string) => void;
}

type LogFilter = 'all' | 'intruder' | 'tamper' | 'unlocked';

export function LogsVaultView({
  events,
  vaultItems,
  intruderEnabled,
  onRequestVerification,
  onClearEvents,
  onLogIntruderSnapshot,
  onAddVaultItem,
  onDecryptVaultItem,
  onDeleteVaultItem,
  onNotify,
}: LogsVaultViewProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [tab, setTab] = useState<'logs' | 'vault'>('logs');
  const [logFilter, setLogFilter] = useState<LogFilter>('all');

  // Vault state
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [newVaultOpen, setNewVaultOpen] = useState(false);
  const [vaultTitle, setVaultTitle] = useState('');
  const [vaultContent, setVaultContent] = useState('');
  const [vaultCategory, setVaultCategory] = useState<EncryptedVaultItem['category']>('note');
  const [decryptedView, setDecryptedView] = useState<{ title: string; text: string } | null>(null);

  // Intruder camera test state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [streamRef, setStreamRef] = useState<MediaStream | null>(null);

  const filteredEvents = events.filter((e) => {
    if (logFilter === 'intruder') {
      return e.type === 'intruder_captured' || e.type === 'failed_pin' || e.type === 'failed_pattern' || e.type === 'decoy_triggered' || e.type === 'lockout_started';
    }
    if (logFilter === 'tamper') {
      return (
        e.type === 'uninstall_blocked' ||
        e.type === 'force_stop_blocked' ||
        e.type === 'safe_mode_blocked' ||
        e.type === 'adb_blocked' ||
        e.type === 'power_menu_blocked' ||
        e.type === 'settings_blocked'
      );
    }
    if (logFilter === 'unlocked') return e.type === 'unlocked';
    return true;
  });

  const stopCamera = () => {
    if (streamRef) {
      streamRef.getTracks().forEach((t) => t.stop());
      setStreamRef(null);
    }
    setCameraActive(false);
  };

  const startCameraTest = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      onNotify('Camera API unavailable in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      setStreamRef(stream);
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      onNotify('Camera permission declined. Intruder alerts still log timestamps.');
    }
  };

  const captureTestSnapshot = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
      onLogIntruderSnapshot(dataUrl);
      onNotify('Test intruder snapshot saved to local log.');
    }
    stopCamera();
  };

  const handleSaveVaultItem = async () => {
    if (!vaultTitle.trim() || !vaultContent.trim()) return;
    await onAddVaultItem(vaultTitle, vaultContent, vaultCategory);
    setVaultTitle('');
    setVaultContent('');
    setNewVaultOpen(false);
    onNotify('Encrypted note sealed with AES-GCM 256-bit.');
  };

  const handleOpenVaultItem = async (item: EncryptedVaultItem) => {
    try {
      const text = await onDecryptVaultItem(item);
      setDecryptedView({ title: item.title, text });
    } catch {
      onNotify('Could not decrypt item. Master PIN may have changed since it was encrypted.');
    }
  };

  const handleUnlockVault = () => {
    onRequestVerification({
      reason: 'vault_access',
      title: 'Unlock Encrypted Vault',
      subtitle: 'Verify your identity to view AES-GCM 256-bit sealed notes.',
      onSuccess: (isDecoy) => {
        if (isDecoy) {
          setVaultUnlocked(false);
          onNotify('Decoy session opened — real vault remains sealed.');
          return;
        }
        setVaultUnlocked(true);
      },
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 animate-fade-in">
      {/* Header + Switcher */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Logs &amp; private vault</h1>
          <p className="mt-1 text-sm" style={{ color: theme.palette.text.secondary }}>
            Review blocked bypass attempts, test intruder snapshots, and store AES-GCM encrypted notes.
          </p>
        </div>

        <div
          className="inline-flex self-start rounded-full p-1"
          style={{ backgroundColor: isDark ? '#1E2521' : '#EBF0EA' }}
        >
          <button
            type="button"
            onClick={() => setTab('logs')}
            className="min-h-[38px] rounded-full px-5 text-xs font-semibold transition-colors whitespace-nowrap"
            style={{
              backgroundColor: tab === 'logs' ? theme.palette.background.paper : 'transparent',
              color: theme.palette.text.primary,
            }}
          >
            Security log ({events.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('vault')}
            className="min-h-[38px] rounded-full px-5 text-xs font-semibold transition-colors whitespace-nowrap"
            style={{
              backgroundColor: tab === 'vault' ? theme.palette.background.paper : 'transparent',
              color: theme.palette.text.primary,
            }}
          >
            Private vault ({vaultItems.length})
          </button>
        </div>
      </div>

      {tab === 'logs' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Event Ledger */}
          <div
            className="rounded-[28px] p-6 sm:p-7 lg:col-span-8"
            style={{
              backgroundColor: theme.palette.background.paper,
              border: `1px solid ${theme.palette.divider}`,
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'all', label: 'All events' },
                  { key: 'intruder', label: 'Intruders' },
                  { key: 'tamper', label: 'Tamper blocks' },
                  { key: 'unlocked', label: 'Unlocks' },
                ].map((f) => {
                  const active = logFilter === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setLogFilter(f.key as LogFilter)}
                      className="min-h-[36px] rounded-full px-3.5 text-xs font-semibold whitespace-nowrap transition-colors"
                      style={{
                        backgroundColor: active
                          ? theme.palette.secondary.main
                          : isDark
                            ? '#1E2521'
                            : '#EFF3EE',
                        color: active
                          ? theme.palette.secondary.contrastText
                          : theme.palette.text.secondary,
                      }}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              <Button
                size="small"
                color="error"
                onClick={() =>
                  onRequestVerification({
                    reason: 'clear_logs',
                    title: 'Clear security log?',
                    subtitle: 'Authenticate before wiping recorded security alerts.',
                    onSuccess: () => {
                      onClearEvents();
                      onNotify('Audit log cleared.');
                    },
                  })
                }
              >
                Clear log
              </Button>
            </div>

            <div className="mt-5 divide-y" style={{ borderColor: theme.palette.divider }}>
              {filteredEvents.length === 0 ? (
                <p className="py-10 text-center text-sm" style={{ color: theme.palette.text.secondary }}>
                  No events in this category yet.
                </p>
              ) : (
                filteredEvents.map((event) => {
                  const SeverityIcon =
                    event.severity === 'critical'
                      ? ShieldRoundedIcon
                      : event.severity === 'warning'
                        ? WarningAmberRoundedIcon
                        : CheckCircleOutlineRoundedIcon;
                  const iconColor =
                    event.severity === 'critical'
                      ? theme.palette.error.main
                      : event.severity === 'warning'
                        ? theme.palette.warning.main
                        : theme.palette.primary.main;

                  return (
                    <div
                      key={event.id}
                      className="flex items-start justify-between gap-4 py-4"
                      style={{ borderColor: theme.palette.divider }}
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <SeverityIcon sx={{ fontSize: 20, mt: 0.2, color: iconColor, flexShrink: 0 }} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">{event.title}</p>
                          <p className="mt-0.5 text-xs" style={{ color: theme.palette.text.secondary }}>
                            {event.detail}
                          </p>
                          <p
                            className="mt-1 font-mono-data text-[11px]"
                            style={{ color: theme.palette.text.secondary }}
                          >
                            {event.timestamp}
                            {event.appName ? ` · ${event.appName}` : ''}
                            {event.simulated ? ' · Simulated' : ''}
                          </p>
                        </div>
                      </div>

                      {event.snapshotDataUrl && (
                        <img
                          src={event.snapshotDataUrl}
                          alt="Captured intruder test frame"
                          className="h-14 w-18 shrink-0 rounded-xl object-cover"
                          style={{ border: `1px solid ${theme.palette.divider}` }}
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Intruder Selfie Hardware Card */}
          <div
            className="flex flex-col rounded-[28px] p-6 sm:p-7 lg:col-span-4"
            style={{
              backgroundColor: theme.palette.background.paper,
              border: `1px solid ${theme.palette.divider}`,
            }}
          >
            <h2 className="text-xl font-semibold">Intruder selfie camera</h2>
            <p className="mt-1 text-sm" style={{ color: theme.palette.text.secondary }}>
              {intruderEnabled
                ? 'Active. Silently logs front-camera evidence locally on repeated wrong entries.'
                : 'Currently paused in Settings.'}
            </p>

            <div
              className="relative mt-5 aspect-square w-full overflow-hidden rounded-3xl"
              style={{ backgroundColor: '#121514', border: `1px solid ${theme.palette.divider}` }}
            >
              {cameraActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
              ) : (
                <img
                  src="/src/assets/images/pixel_camera_lens_1797613750372.jpg"
                  alt="Front camera lens close-up"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            <div className="mt-5 flex flex-col gap-2">
              {!cameraActive ? (
                <Button
                  variant="contained"
                  startIcon={<PhotoCameraRoundedIcon />}
                  onClick={() => void startCameraTest()}
                >
                  Test camera capture
                </Button>
              ) : (
                <>
                  <Button
                    variant="contained"
                    startIcon={<PhotoCameraRoundedIcon />}
                    onClick={captureTestSnapshot}
                  >
                    Save test snapshot
                  </Button>
                  <Button variant="text" onClick={stopCamera}>
                    Cancel camera
                  </Button>
                </>
              )}
              <p className="mt-1 text-center text-xs" style={{ color: theme.palette.text.secondary }}>
                Snapshots stay strictly on this device.
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'vault' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div
            className="relative min-h-[260px] overflow-hidden rounded-[28px] lg:col-span-5"
            style={{
              backgroundColor: isDark ? '#1A1F1C' : '#E7ECE9',
              border: `1px solid ${theme.palette.divider}`,
            }}
          >
            <img
              src="/src/assets/images/pixel_vault_surface_1797613750001.jpg"
              alt="Frosted architectural glass blocks"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 text-white">
              <p className="text-xs font-medium text-white/80">Local authenticated encryption</p>
              <h2 className="mt-1 text-2xl font-semibold">AES-GCM 256-bit vault</h2>
              <p className="mt-1.5 text-sm text-white/80">
                Store private recovery codes, IDs, and sensitive notes sealed with your Master PIN key.
              </p>
            </div>
          </div>

          <div
            className="flex flex-col rounded-[28px] p-6 sm:p-7 lg:col-span-7"
            style={{
              backgroundColor: theme.palette.background.paper,
              border: `1px solid ${theme.palette.divider}`,
            }}
          >
            {!vaultUnlocked ? (
              <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                <LockOpenRoundedIcon sx={{ fontSize: 40, color: theme.palette.primary.main }} />
                <h3 className="mt-3 text-xl font-semibold">Vault is sealed</h3>
                <p className="mt-1.5 max-w-sm text-sm" style={{ color: theme.palette.text.secondary }}>
                  Authenticate to decrypt or add new local AES-GCM notes.
                </p>
                <Button
                  variant="contained"
                  size="large"
                  sx={{ mt: 3 }}
                  onClick={handleUnlockVault}
                >
                  Unlock vault
                </Button>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-semibold">Encrypted items</h3>
                    <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
                      {vaultItems.length} local items stored
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="small" onClick={() => setVaultUnlocked(false)}>
                      Lock now
                    </Button>
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<AddRoundedIcon />}
                      onClick={() => setNewVaultOpen(true)}
                    >
                      New item
                    </Button>
                  </div>
                </div>

                {vaultItems.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="text-sm" style={{ color: theme.palette.text.secondary }}>
                      No encrypted notes yet. Add a private note, backup code, or document reference.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 divide-y" style={{ borderColor: theme.palette.divider }}>
                    {vaultItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-4 py-3.5"
                        style={{ borderColor: theme.palette.divider }}
                      >
                        <button
                          type="button"
                          onClick={() => void handleOpenVaultItem(item)}
                          className="min-w-0 flex-1 text-left hover:opacity-80"
                        >
                          <p className="truncate text-sm font-semibold">{item.title}</p>
                          <p className="mt-0.5 text-xs" style={{ color: theme.palette.text.secondary }}>
                            {item.category.charAt(0).toUpperCase() + item.category.slice(1)} ·{' '}
                            {item.createdAt} · AES-GCM sealed
                          </p>
                        </button>
                        <IconButton
                          color="error"
                          aria-label={`Delete ${item.title}`}
                          onClick={() => onDeleteVaultItem(item.id)}
                        >
                          <DeleteOutlineRoundedIcon fontSize="small" />
                        </IconButton>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Encrypted Note Dialog */}
      <Dialog open={newVaultOpen} onClose={() => setNewVaultOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>New encrypted vault item</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
          <TextField
            label="Title"
            value={vaultTitle}
            onChange={(e) => setVaultTitle(e.target.value)}
            fullWidth
            autoFocus
          />
          <FormControl fullWidth size="small">
            <InputLabel>Category</InputLabel>
            <Select
              label="Category"
              value={vaultCategory}
              onChange={(e) => setVaultCategory(e.target.value as EncryptedVaultItem['category'])}
            >
              <MenuItem value="note">Private note</MenuItem>
              <MenuItem value="code">Backup / 2FA code</MenuItem>
              <MenuItem value="document">ID / document reference</MenuItem>
            </Select>
          </FormControl>
          <TextField
            label="Protected content"
            value={vaultContent}
            onChange={(e) => setVaultContent(e.target.value)}
            multiline
            rows={4}
            fullWidth
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setNewVaultOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!vaultTitle.trim() || !vaultContent.trim()}
            onClick={() => void handleSaveVaultItem()}
          >
            Encrypt &amp; save
          </Button>
        </DialogActions>
      </Dialog>

      {/* Decrypted View Dialog */}
      <Dialog
        open={Boolean(decryptedView)}
        onClose={() => setDecryptedView(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>{decryptedView?.title}</span>
          <IconButton onClick={() => setDecryptedView(null)} size="small">
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <div
            className="rounded-2xl p-4 font-mono-data text-sm whitespace-pre-wrap"
            style={{ backgroundColor: isDark ? '#1E2521' : '#EFF3EE' }}
          >
            {decryptedView?.text}
          </div>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button variant="contained" onClick={() => setDecryptedView(null)}>
            Close &amp; re-seal
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
