import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, IconButton, TextField, useTheme } from '@mui/material';
import BackspaceRoundedIcon from '@mui/icons-material/BackspaceRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import FingerprintRoundedIcon from '@mui/icons-material/FingerprintRounded';
import FaceRoundedIcon from '@mui/icons-material/FaceRounded';
import KeyRoundedIcon from '@mui/icons-material/KeyRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import PatternRoundedIcon from '@mui/icons-material/PatternRounded';
import DialpadRoundedIcon from '@mui/icons-material/DialpadRounded';
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded';
import type { AuthMethod, LockPromptRequest, PrivacyConfig } from '../types/security';
import { AppIconBadge } from './AppIconBadge';
import { PatternPad } from './PatternPad';

interface LockScreenOverlayProps {
  request: LockPromptRequest | null;
  privacy: PrivacyConfig;
  pinLength: 4 | 6 | 8;
  failedStreak: number;
  lockoutUntil: number | null;
  onClose: () => void;
  onVerifyPin: (pin: string, appName?: string) => Promise<{ ok: boolean; isDecoy: boolean; lockedOutSeconds: number }>;
  onVerifyPattern: (nodes: number[], appName?: string) => Promise<{ ok: boolean; lockedOutSeconds: number }>;
  onVerifyRecovery: (key: string) => Promise<boolean>;
  onBiometricSuccess: (method: 'fingerprint' | 'face', appName?: string) => void;
}

function makeKeypadDigits(scrambled: boolean): string[] {
  const base = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  if (!scrambled) return base;
  const copy = [...base];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function LockScreenOverlay({
  request,
  privacy,
  pinLength,
  failedStreak,
  lockoutUntil,
  onClose,
  onVerifyPin,
  onVerifyPattern,
  onVerifyRecovery,
  onBiometricSuccess,
}: LockScreenOverlayProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [mode, setMode] = useState<'pin' | 'pattern' | 'biometric' | 'recovery'>('pin');
  const [pinInput, setPinInput] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [shaking, setShaking] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [remainingSecs, setRemainingSecs] = useState(0);

  // Fake crash cover state
  const [crashActive, setCrashActive] = useState(false);
  const [crashTaps, setCrashTaps] = useState(0);

  // Biometric hold timer
  const [bioProgress, setBioProgress] = useState(0);
  const [bioMode, setBioMode] = useState<'fingerprint' | 'face'>('fingerprint');
  const bioIntervalRef = useRef<number | null>(null);

  const digits = useMemo(
    () => makeKeypadDigits(privacy.scrambledKeypad),
    [privacy.scrambledKeypad, request?.title]
  );

  useEffect(() => {
    if (!request) return;
    setPinInput('');
    setRecoveryInput('');
    setStatusMessage('');
    setShaking(false);
    setBioProgress(0);
    const shouldCover = Boolean(request.allowFakeCrash && (request.app?.fakeCrashCover || privacy.fakeCrashGlobal));
    setCrashActive(shouldCover);
    setCrashTaps(0);
    if (request.requireRecovery) {
      setMode('recovery');
    } else {
      const initial: AuthMethod = privacy.activeAuthMethod;
      if (initial === 'biometric' && !privacy.biometricEnabled) {
        setMode('pin');
      } else {
        setMode(initial);
      }
    }
  }, [request, privacy.activeAuthMethod, privacy.biometricEnabled, privacy.fakeCrashGlobal]);

  useEffect(() => {
    if (!lockoutUntil) {
      setRemainingSecs(0);
      return;
    }
    const tick = () => {
      const secs = Math.max(0, Math.ceil((lockoutUntil - Date.now()) / 1000));
      setRemainingSecs(secs);
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [lockoutUntil]);

  useEffect(() => {
    return () => {
      if (bioIntervalRef.current) window.clearInterval(bioIntervalRef.current);
    };
  }, []);

  const triggerError = (msg: string) => {
    setStatusMessage(msg);
    setShaking(true);
    window.setTimeout(() => setShaking(false), 360);
  };

  const handlePinDigit = async (digit: string) => {
    if (!request || remainingSecs > 0 || verifying) return;
    if (pinInput.length >= pinLength) return;
    const next = pinInput + digit;
    setPinInput(next);
    setStatusMessage('');
    if (next.length === pinLength) {
      setVerifying(true);
      const res = await onVerifyPin(next, request.app?.name);
      setVerifying(false);
      if (res.ok) {
        setPinInput('');
        request.onSuccess?.(res.isDecoy);
        onClose();
      } else {
        setPinInput('');
        if (res.lockedOutSeconds > 0) {
          triggerError(`Too many attempts. Locked for ${res.lockedOutSeconds}s.`);
        } else {
          triggerError('Incorrect PIN. Try again.');
        }
      }
    }
  };

  const handleBackspace = () => {
    if (remainingSecs > 0 || verifying) return;
    setPinInput((p) => p.slice(0, -1));
    setStatusMessage('');
  };

  useEffect(() => {
    if (!request || crashActive || mode !== 'pin') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        void handlePinDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape' && request.reason !== 'console_unlock') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handlePatternComplete = async (nodes: number[]) => {
    if (!request || remainingSecs > 0 || verifying) return;
    setVerifying(true);
    const res = await onVerifyPattern(nodes, request.app?.name);
    setVerifying(false);
    if (res.ok) {
      request.onSuccess?.(false);
      onClose();
    } else if (res.lockedOutSeconds > 0) {
      triggerError(`Too many attempts. Locked for ${res.lockedOutSeconds}s.`);
    } else {
      triggerError('Pattern did not match. Default demo is top-left → center → bottom-right L.');
    }
  };

  const handleRecoverySubmit = async () => {
    if (!request || !recoveryInput.trim()) return;
    setVerifying(true);
    const ok = await onVerifyRecovery(recoveryInput);
    setVerifying(false);
    if (ok) {
      request.onSuccess?.(false);
      onClose();
    } else {
      triggerError('Recovery key did not match.');
    }
  };

  const startBiometricHold = () => {
    if (!request || remainingSecs > 0) return;
    if (bioIntervalRef.current) window.clearInterval(bioIntervalRef.current);
    setStatusMessage('');
    let current = 0;
    bioIntervalRef.current = window.setInterval(() => {
      current += 8;
      if (current >= 100) {
        if (bioIntervalRef.current) window.clearInterval(bioIntervalRef.current);
        bioIntervalRef.current = null;
        setBioProgress(100);
        onBiometricSuccess(bioMode, request.app?.name);
        request.onSuccess?.(false);
        onClose();
      } else {
        setBioProgress(current);
      }
    }, 35);
  };

  const stopBiometricHold = () => {
    if (bioIntervalRef.current) {
      window.clearInterval(bioIntervalRef.current);
      bioIntervalRef.current = null;
    }
    if (bioProgress < 100) {
      setBioProgress(0);
    }
  };

  if (!request) return null;

  // Authentic Pixel Fake Crash Cover Screen
  if (crashActive) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-6"
        style={{ backgroundColor: isDark ? '#0B0D0C' : '#E8ECE9' }}
        role="dialog"
        aria-modal="true"
        aria-label="Fake crash cover screen"
      >
        <div
          className="w-full max-w-sm rounded-[28px] p-6 animate-fade-in"
          style={{
            backgroundColor: theme.palette.background.paper,
            border: `1px solid ${theme.palette.divider}`,
          }}
        >
          <div className="mb-3 flex items-center gap-3">
            <ErrorOutlineRoundedIcon color="error" />
            <h2 className="text-lg font-semibold">
              {request.app?.name ?? 'App'} keeps stopping
            </h2>
          </div>
          <p className="text-sm" style={{ color: theme.palette.text.secondary }}>
            Cover screen active to deter unauthorized access. Tap &ldquo;Close app&rdquo; three
            times to open the Pixel App Lock prompt.
          </p>
          <div className="mt-6 flex flex-col gap-1">
            <Button
              variant="text"
              fullWidth
              sx={{ justifyContent: 'flex-start', borderRadius: 3, py: 1.4 }}
              onClick={() => setCrashActive(false)}
            >
              App info
            </Button>
            <Button
              variant="text"
              fullWidth
              sx={{ justifyContent: 'flex-start', borderRadius: 3, py: 1.4 }}
              onClick={() => {
                const next = crashTaps + 1;
                setCrashTaps(next);
                if (next >= 3) {
                  setCrashActive(false);
                }
              }}
            >
              Close app {crashTaps > 0 ? `(${crashTaps}/3)` : ''}
            </Button>
          </div>
          <div className="mt-4 flex justify-end border-t pt-3" style={{ borderColor: theme.palette.divider }}>
            <Button size="small" onClick={onClose}>
              Dismiss preview
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      style={{
        backgroundColor: isDark ? 'rgba(9, 12, 10, 0.94)' : 'rgba(241, 244, 240, 0.94)',
        backdropFilter: 'blur(20px)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={request.title}
    >
      <div
        className={`relative flex w-full max-w-[420px] flex-col rounded-[32px] p-6 sm:p-7 ${
          shaking ? 'animate-shake' : 'animate-fade-in'
        }`}
        style={{
          backgroundColor: theme.palette.background.paper,
          border: `1px solid ${theme.palette.divider}`,
        }}
      >
        {request.reason !== 'console_unlock' && (
          <IconButton
            onClick={onClose}
            aria-label="Close lock prompt"
            sx={{ position: 'absolute', top: 14, right: 14 }}
          >
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        )}

        {/* Header */}
        <div className="flex flex-col items-center text-center">
          <div className="mb-3">
            {request.app ? (
              <AppIconBadge iconKey={request.app.iconKey} color={request.app.accentColor} size={52} />
            ) : (
              <div
                className="flex h-[52px] w-[52px] items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: theme.palette.secondary.main,
                  color: theme.palette.secondary.contrastText,
                }}
              >
                <LockRoundedIcon />
              </div>
            )}
          </div>
          <h2 className="text-xl font-semibold tracking-tight">{request.title}</h2>
          <p className="mt-1 max-w-xs text-sm" style={{ color: theme.palette.text.secondary }}>
            {request.subtitle}
          </p>

          {(privacy.preventScreenshots || privacy.scrambledKeypad) && (
            <div
              className="mt-2 flex items-center gap-2 text-xs"
              style={{ color: theme.palette.text.secondary }}
            >
              <VisibilityOffRoundedIcon sx={{ fontSize: 14 }} />
              <span>
                {[
                  privacy.preventScreenshots ? 'Screenshots blocked' : null,
                  privacy.scrambledKeypad && mode === 'pin' ? 'Scrambled keypad' : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          )}
        </div>

        {/* Status / Lockout countdown */}
        <div className="mt-4 min-h-[24px] text-center">
          {remainingSecs > 0 ? (
            <p className="font-mono-data text-sm font-medium" style={{ color: theme.palette.error.main }}>
              Security cooldown active · {remainingSecs}s remaining
            </p>
          ) : statusMessage ? (
            <p className="text-sm font-medium" style={{ color: theme.palette.error.main }}>
              {statusMessage}
            </p>
          ) : failedStreak > 0 ? (
            <p className="text-xs" style={{ color: theme.palette.text.secondary }}>
              Failed attempts: <span className="tabular-nums font-medium">{failedStreak}</span>
            </p>
          ) : null}
        </div>

        {/* PIN Mode */}
        {mode === 'pin' && (
          <div className="mt-2 flex flex-col items-center">
            <div className="mb-6 flex items-center gap-3.5" aria-label={`PIN progress: ${pinInput.length} of ${pinLength}`}>
              {Array.from({ length: pinLength }).map((_, idx) => {
                const filled = !privacy.hidePinFeedback && idx < pinInput.length;
                return (
                  <div
                    key={idx}
                    className="h-3.5 w-3.5 rounded-full transition-transform duration-150"
                    style={{
                      backgroundColor: filled ? theme.palette.primary.main : 'transparent',
                      border: `2px solid ${
                        filled ? theme.palette.primary.main : theme.palette.text.secondary
                      }`,
                      opacity: privacy.hidePinFeedback ? 0.4 : 1,
                      transform: filled ? 'scale(1.15)' : 'scale(1)',
                    }}
                  />
                );
              })}
            </div>

            <div className="grid w-full max-w-[276px] grid-cols-3 gap-3">
              {digits.slice(0, 9).map((digit) => (
                <button
                  key={digit}
                  type="button"
                  disabled={remainingSecs > 0 || verifying}
                  onClick={() => void handlePinDigit(digit)}
                  className="flex h-[64px] w-full items-center justify-center rounded-full text-2xl font-medium tabular-nums transition-transform duration-100 active:scale-95 disabled:opacity-40"
                  style={{
                    backgroundColor: isDark ? '#212824' : '#ECF0EB',
                    color: theme.palette.text.primary,
                  }}
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                disabled={remainingSecs > 0}
                onClick={() => setPinInput('')}
                className="flex h-[64px] w-full items-center justify-center rounded-full text-xs font-semibold transition-opacity hover:opacity-80 disabled:opacity-40"
                style={{ color: theme.palette.text.secondary }}
              >
                Clear
              </button>
              <button
                type="button"
                disabled={remainingSecs > 0 || verifying}
                onClick={() => void handlePinDigit(digits[9])}
                className="flex h-[64px] w-full items-center justify-center rounded-full text-2xl font-medium tabular-nums transition-transform duration-100 active:scale-95 disabled:opacity-40"
                style={{
                  backgroundColor: isDark ? '#212824' : '#ECF0EB',
                  color: theme.palette.text.primary,
                }}
              >
                {digits[9]}
              </button>
              <button
                type="button"
                disabled={remainingSecs > 0 || verifying}
                onClick={handleBackspace}
                aria-label="Delete last digit"
                className="flex h-[64px] w-full items-center justify-center rounded-full transition-opacity hover:opacity-80 disabled:opacity-40"
                style={{ color: theme.palette.text.primary }}
              >
                <BackspaceRoundedIcon />
              </button>
            </div>
          </div>
        )}

        {/* Pattern Mode */}
        {mode === 'pattern' && (
          <div className="mt-1 flex flex-col items-center">
            <PatternPad
              size={3}
              invisibleTrail={privacy.invisiblePattern}
              disabled={remainingSecs > 0 || verifying}
              error={shaking}
              primaryColor={theme.palette.primary.main}
              errorColor={theme.palette.error.main}
              dotBaseColor={isDark ? '#546058' : '#A9B2AC'}
              onComplete={(nodes) => void handlePatternComplete(nodes)}
            />
            <p className="mt-2 text-xs" style={{ color: theme.palette.text.secondary }}>
              {privacy.invisiblePattern
                ? 'Invisible pattern trail enabled'
                : 'Draw your unlock pattern (at least 4 dots)'}
            </p>
          </div>
        )}

        {/* Biometric Mode */}
        {mode === 'biometric' && (
          <div className="my-6 flex flex-col items-center">
            <div className="mb-5 flex items-center gap-2 rounded-full p-1" style={{ backgroundColor: isDark ? '#202622' : '#EDF1EC' }}>
              <button
                type="button"
                onClick={() => setBioMode('fingerprint')}
                className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
                style={{
                  backgroundColor: bioMode === 'fingerprint' ? theme.palette.background.paper : 'transparent',
                  color: theme.palette.text.primary,
                }}
              >
                <FingerprintRoundedIcon sx={{ fontSize: 16 }} />
                Fingerprint
              </button>
              <button
                type="button"
                onClick={() => setBioMode('face')}
                className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
                style={{
                  backgroundColor: bioMode === 'face' ? theme.palette.background.paper : 'transparent',
                  color: theme.palette.text.primary,
                }}
              >
                <FaceRoundedIcon sx={{ fontSize: 16 }} />
                Face Unlock
              </button>
            </div>

            <button
              type="button"
              onPointerDown={startBiometricHold}
              onPointerUp={stopBiometricHold}
              onPointerLeave={stopBiometricHold}
              onPointerCancel={stopBiometricHold}
              disabled={remainingSecs > 0}
              className={`relative flex h-28 w-28 items-center justify-center rounded-full select-none transition-transform active:scale-95 ${
                bioProgress > 0 ? '' : 'animate-biometric'
              }`}
              style={{
                backgroundColor: theme.palette.secondary.main,
                color: theme.palette.primary.main,
              }}
              aria-label={`Hold to verify with ${bioMode}`}
            >
              <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 112 112">
                <circle
                  cx="56"
                  cy="56"
                  r="52"
                  fill="none"
                  stroke={theme.palette.primary.main}
                  strokeWidth="4"
                  opacity={0.18}
                />
                <circle
                  cx="56"
                  cy="56"
                  r="52"
                  fill="none"
                  stroke={theme.palette.primary.main}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={326.7}
                  strokeDashoffset={326.7 * (1 - bioProgress / 100)}
                />
              </svg>
              {bioMode === 'fingerprint' ? (
                <FingerprintRoundedIcon sx={{ fontSize: 48 }} />
              ) : (
                <FaceRoundedIcon sx={{ fontSize: 48 }} />
              )}
            </button>
            <p className="mt-4 text-sm font-medium">
              {bioProgress > 0
                ? 'Verifying Class 3 sensor…'
                : bioMode === 'fingerprint'
                  ? 'Press and hold ultrasonic sensor'
                  : 'Press and hold to simulate Face Unlock'}
            </p>
            <p className="mt-1 text-xs" style={{ color: theme.palette.text.secondary }}>
              Interactive preview of Pixel BiometricPrompt
            </p>
          </div>
        )}

        {/* Recovery Key Mode */}
        {mode === 'recovery' && (
          <div className="my-4 flex flex-col gap-3">
            <TextField
              label="Emergency recovery key"
              placeholder="XXXX-XXXX-XXXX-XXXX"
              value={recoveryInput}
              onChange={(e) => setRecoveryInput(e.target.value.toUpperCase())}
              fullWidth
              slotProps={{
                htmlInput: {
                  style: { fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.08em' },
                },
              }}
            />
            <Button
              variant="contained"
              size="large"
              disabled={!recoveryInput.trim() || verifying}
              onClick={() => void handleRecoverySubmit()}
            >
              Verify recovery key
            </Button>
          </div>
        )}

        {/* Mode Switcher Footer */}
        <div
          className="mt-6 flex flex-wrap items-center justify-center gap-1 border-t pt-4"
          style={{ borderColor: theme.palette.divider }}
        >
          <Button
            size="small"
            variant={mode === 'pin' ? 'contained' : 'text'}
            color={mode === 'pin' ? 'secondary' : 'inherit'}
            startIcon={<DialpadRoundedIcon sx={{ fontSize: 16 }} />}
            onClick={() => {
              setMode('pin');
              setStatusMessage('');
            }}
          >
            PIN
          </Button>
          <Button
            size="small"
            variant={mode === 'pattern' ? 'contained' : 'text'}
            color={mode === 'pattern' ? 'secondary' : 'inherit'}
            startIcon={<PatternRoundedIcon sx={{ fontSize: 16 }} />}
            onClick={() => {
              setMode('pattern');
              setStatusMessage('');
            }}
          >
            Pattern
          </Button>
          {privacy.biometricEnabled && !request.requireRecovery && (
            <Button
              size="small"
              variant={mode === 'biometric' ? 'contained' : 'text'}
              color={mode === 'biometric' ? 'secondary' : 'inherit'}
              startIcon={<FingerprintRoundedIcon sx={{ fontSize: 16 }} />}
              onClick={() => {
                setMode('biometric');
                setStatusMessage('');
              }}
            >
              Biometric
            </Button>
          )}
          <Button
            size="small"
            variant={mode === 'recovery' ? 'contained' : 'text'}
            color={mode === 'recovery' ? 'secondary' : 'inherit'}
            startIcon={<KeyRoundedIcon sx={{ fontSize: 16 }} />}
            onClick={() => {
              setMode('recovery');
              setStatusMessage('');
            }}
          >
            Recovery
          </Button>
        </div>
      </div>
    </div>
  );
}
