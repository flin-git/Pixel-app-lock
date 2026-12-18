import { useMemo, useState } from 'react';
import {
  Button,
  Drawer,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Switch,
  TextField,
  useTheme,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import TuneRoundedIcon from '@mui/icons-material/TuneRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import type { AppCategory, ProtectedApp, RelockDelay, StrictnessMode } from '../types/security';
import { AppIconBadge } from '../components/AppIconBadge';

interface AppsViewProps {
  apps: ProtectedApp[];
  onToggleLock: (appId: string) => void;
  onUpdateApp: (appId: string, patch: Partial<ProtectedApp>) => void;
  onApplyPreset: (preset: 'essential' | 'finance' | 'all' | 'minimal') => void;
  onTestAppLock: (app: ProtectedApp) => void;
}

type FilterKey = 'all' | 'locked' | 'unlocked' | AppCategory;

const FILTER_TABS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'locked', label: 'Locked' },
  { key: 'system', label: 'System' },
  { key: 'finance', label: 'Finance' },
  { key: 'social', label: 'Messaging' },
  { key: 'media', label: 'Media' },
  { key: 'productivity', label: 'Productivity' },
  { key: 'unlocked', label: 'Unlocked' },
];

export function AppsView({
  apps,
  onToggleLock,
  onUpdateApp,
  onApplyPreset,
  onTestAppLock,
}: AppsViewProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [editingAppId, setEditingAppId] = useState<string | null>(null);

  const editingApp = useMemo(
    () => apps.find((a) => a.id === editingAppId) ?? null,
    [apps, editingAppId]
  );

  const filteredApps = useMemo(() => {
    return apps.filter((app) => {
      if (filter === 'locked' && !app.locked) return false;
      if (filter === 'unlocked' && app.locked) return false;
      if (
        filter !== 'all' &&
        filter !== 'locked' &&
        filter !== 'unlocked' &&
        app.category !== filter
      ) {
        return false;
      }
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        app.name.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q)
      );
    });
  }, [apps, filter, query]);

  const lockedCount = apps.filter((a) => a.locked).length;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Protected apps</h1>
          <p className="mt-1 text-sm" style={{ color: theme.palette.text.secondary }}>
            <span className="tabular-nums font-medium">{lockedCount}</span> of{' '}
            <span className="tabular-nums">{apps.length}</span> apps locked · Configure per-app
            re-lock timers, fake crash covers, and notification privacy.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="small" variant="outlined" onClick={() => onApplyPreset('essential')}>
            Essential preset
          </Button>
          <Button size="small" variant="outlined" onClick={() => onApplyPreset('finance')}>
            Finance &amp; system
          </Button>
          <Button size="small" variant="contained" onClick={() => onApplyPreset('all')}>
            Lock all
          </Button>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div
        className="flex flex-col gap-4 rounded-[24px] p-5"
        style={{
          backgroundColor: theme.palette.background.paper,
          border: `1px solid ${theme.palette.divider}`,
        }}
      >
        <TextField
          placeholder="Search apps or package names (e.g. com.android.settings)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          size="small"
          fullWidth
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className="min-h-[38px] shrink-0 whitespace-nowrap rounded-full px-4 text-xs font-semibold transition-colors"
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
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* App List */}
      <div
        className="overflow-hidden rounded-[28px]"
        style={{
          backgroundColor: theme.palette.background.paper,
          border: `1px solid ${theme.palette.divider}`,
        }}
      >
        {filteredApps.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium">No apps match this filter.</p>
            <Button size="small" sx={{ mt: 1.5 }} onClick={() => { setQuery(''); setFilter('all'); }}>
              Clear filters
            </Button>
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: theme.palette.divider }}>
            {filteredApps.map((app) => {
              const metaParts = [
                app.category.charAt(0).toUpperCase() + app.category.slice(1),
                app.isPixelExclusive ? 'Pixel exclusive' : null,
                app.isCriticalSystem ? 'Critical system' : null,
                app.fakeCrashCover ? 'Fake crash cover' : null,
                app.hideNotifications ? 'Notifications hidden' : null,
              ].filter(Boolean);

              return (
                <div
                  key={app.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center sm:px-6"
                  style={{ borderColor: theme.palette.divider }}
                >
                  <button
                    type="button"
                    onClick={() => setEditingAppId(app.id)}
                    className="flex min-w-0 flex-1 items-center gap-4 text-left"
                  >
                    <AppIconBadge iconKey={app.iconKey} color={app.accentColor} size={46} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[15px] font-semibold">{app.name}</span>
                        {app.locked && (
                          <span
                            className="text-xs font-medium"
                            style={{ color: theme.palette.primary.main }}
                          >
                            · Locked
                          </span>
                        )}
                      </div>
                      <p
                        className="mt-0.5 truncate text-xs"
                        style={{ color: theme.palette.text.secondary }}
                      >
                        {metaParts.join(' · ')}
                      </p>
                      <p
                        className="mt-0.5 truncate font-mono-data text-[11px]"
                        style={{ color: theme.palette.text.secondary }}
                      >
                        {app.packageName}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center justify-end gap-2">
                    <Button
                      size="small"
                      variant="text"
                      startIcon={<PlayArrowRoundedIcon sx={{ fontSize: 16 }} />}
                      onClick={() => onTestAppLock(app)}
                    >
                      Test
                    </Button>
                    <IconButton
                      onClick={() => setEditingAppId(app.id)}
                      aria-label={`Configure ${app.name} rules`}
                      sx={{ minWidth: 44, minHeight: 44 }}
                    >
                      <TuneRoundedIcon fontSize="small" />
                    </IconButton>
                    <Switch
                      checked={app.locked}
                      onChange={() => onToggleLock(app.id)}
                      slotProps={{ input: { 'aria-label': `Lock ${app.name}` } }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Per-App Granular Rules Drawer */}
      <Drawer
        anchor="right"
        open={Boolean(editingApp)}
        onClose={() => setEditingAppId(null)}
        slotProps={{
          paper: {
            sx: {
              width: { xs: '100%', sm: 420 },
              p: 3,
            },
          },
        }}
      >
        {editingApp && (
          <div className="flex h-full flex-col gap-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <AppIconBadge
                  iconKey={editingApp.iconKey}
                  color={editingApp.accentColor}
                  size={48}
                />
                <div>
                  <h2 className="text-lg font-semibold">{editingApp.name}</h2>
                  <p
                    className="font-mono-data text-xs"
                    style={{ color: theme.palette.text.secondary }}
                  >
                    {editingApp.packageName}
                  </p>
                </div>
              </div>
              <IconButton onClick={() => setEditingAppId(null)} aria-label="Close drawer">
                <CloseRoundedIcon />
              </IconButton>
            </div>

            <div
              className="flex items-center justify-between rounded-2xl p-4"
              style={{ backgroundColor: isDark ? '#1E2521' : '#EFF3EE' }}
            >
              <div>
                <p className="text-sm font-semibold">App lock enabled</p>
                <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
                  Intercept launch requests immediately.
                </p>
              </div>
              <Switch
                checked={editingApp.locked}
                onChange={() => onToggleLock(editingApp.id)}
              />
            </div>

            <FormControl fullWidth size="small">
              <InputLabel>Re-lock timing</InputLabel>
              <Select
                label="Re-lock timing"
                value={editingApp.relockDelay}
                onChange={(e) =>
                  onUpdateApp(editingApp.id, { relockDelay: e.target.value as RelockDelay })
                }
              >
                <MenuItem value="immediate">Immediately after leaving app</MenuItem>
                <MenuItem value="screen_off">When screen turns off</MenuItem>
                <MenuItem value="1m">After 1 minute</MenuItem>
                <MenuItem value="5m">After 5 minutes</MenuItem>
                <MenuItem value="30m">After 30 minutes</MenuItem>
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel>Verification strictness</InputLabel>
              <Select
                label="Verification strictness"
                value={editingApp.strictMode}
                onChange={(e) =>
                  onUpdateApp(editingApp.id, { strictMode: e.target.value as StrictnessMode })
                }
              >
                <MenuItem value="standard">Standard (PIN, Pattern, or Biometric)</MenuItem>
                <MenuItem value="strict">Strict (Disable trusted Wi-Fi bypass)</MenuItem>
                <MenuItem value="dual">Dual-factor (PIN / Pattern recommended)</MenuItem>
              </Select>
            </FormControl>

            <div className="divide-y" style={{ borderColor: theme.palette.divider }}>
              <div className="flex items-center justify-between py-3.5">
                <div className="pr-4">
                  <p className="text-sm font-medium">Hide notification content</p>
                  <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
                    Replaces previews with &ldquo;Sensitive content hidden&rdquo;.
                  </p>
                </div>
                <Switch
                  checked={editingApp.hideNotifications}
                  onChange={(e) =>
                    onUpdateApp(editingApp.id, { hideNotifications: e.target.checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between py-3.5">
                <div className="pr-4">
                  <p className="text-sm font-medium">Fake crash cover screen</p>
                  <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
                    Shows a simulated &ldquo;keeps stopping&rdquo; alert until tapped 3 times.
                  </p>
                </div>
                <Switch
                  checked={editingApp.fakeCrashCover}
                  onChange={(e) =>
                    onUpdateApp(editingApp.id, { fakeCrashCover: e.target.checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between py-3.5">
                <div className="pr-4">
                  <p className="text-sm font-medium">Hide from Recents (FLAG_SECURE)</p>
                  <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
                    Blanks the app preview card in Android task switcher.
                  </p>
                </div>
                <Switch
                  checked={editingApp.hideFromRecents}
                  onChange={(e) =>
                    onUpdateApp(editingApp.id, { hideFromRecents: e.target.checked })
                  }
                />
              </div>
            </div>

            <div className="mt-auto flex flex-col gap-2">
              <div className="mb-1 flex items-center justify-between text-xs" style={{ color: theme.palette.text.secondary }}>
                <span>Total unlocks</span>
                <span className="tabular-nums font-medium">{editingApp.unlockCount}</span>
              </div>
              <Button
                variant="contained"
                size="large"
                startIcon={<PlayArrowRoundedIcon />}
                onClick={() => {
                  setEditingAppId(null);
                  onTestAppLock(editingApp);
                }}
              >
                Preview lock screen
              </Button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
