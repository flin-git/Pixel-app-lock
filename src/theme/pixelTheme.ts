import { createTheme, type Theme } from '@mui/material/styles';
import type { PixelPaletteId } from '../types/security';

export interface PaletteTokens {
  id: PixelPaletteId;
  label: string;
  description: string;
  light: {
    primary: string;
    onPrimary: string;
    primaryContainer: string;
    onPrimaryContainer: string;
    bg: string;
    surface: string;
    surfaceAlt: string;
    border: string;
    text: string;
    textMuted: string;
  };
  dark: {
    primary: string;
    onPrimary: string;
    primaryContainer: string;
    onPrimaryContainer: string;
    bg: string;
    surface: string;
    surfaceAlt: string;
    border: string;
    text: string;
    textMuted: string;
  };
}

export const PIXEL_PALETTES: Record<PixelPaletteId, PaletteTokens> = {
  hazel: {
    id: 'hazel',
    label: 'Pixel Hazel',
    description: 'Calm mineral sage inspired by Pixel porcelain & hazel hardware.',
    light: {
      primary: '#2E6A50',
      onPrimary: '#FFFFFF',
      primaryContainer: '#D5EBDD',
      onPrimaryContainer: '#123626',
      bg: '#F6F8F5',
      surface: '#FFFFFF',
      surfaceAlt: '#ECF0EB',
      border: 'rgba(24, 29, 26, 0.08)',
      text: '#191C1A',
      textMuted: '#545B56',
    },
    dark: {
      primary: '#8CD4B1',
      onPrimary: '#083825',
      primaryContainer: '#185039',
      onPrimaryContainer: '#CBEEDB',
      bg: '#0E1210',
      surface: '#161B18',
      surfaceAlt: '#1F2622',
      border: 'rgba(232, 238, 234, 0.09)',
      text: '#E6EBE7',
      textMuted: '#99A39D',
    },
  },
  bay: {
    id: 'bay',
    label: 'Pixel Bay',
    description: 'Crisp anodized cobalt tuned for high outdoor legibility.',
    light: {
      primary: '#1E5F94',
      onPrimary: '#FFFFFF',
      primaryContainer: '#D6E7F8',
      onPrimaryContainer: '#0C3152',
      bg: '#F4F7FA',
      surface: '#FFFFFF',
      surfaceAlt: '#EAF0F6',
      border: 'rgba(22, 28, 36, 0.08)',
      text: '#171C21',
      textMuted: '#505A66',
    },
    dark: {
      primary: '#97CBFF',
      onPrimary: '#003258',
      primaryContainer: '#0F4977',
      onPrimaryContainer: '#D1E7FF',
      bg: '#0E1216',
      surface: '#161B21',
      surfaceAlt: '#1E252D',
      border: 'rgba(228, 236, 246, 0.09)',
      text: '#E5EBF2',
      textMuted: '#98A3B0',
    },
  },
  iris: {
    id: 'iris',
    label: 'Pixel Iris',
    description: 'Subdued slate-indigo tone balanced for focused security review.',
    light: {
      primary: '#4B5587',
      onPrimary: '#FFFFFF',
      primaryContainer: '#E0E4F7',
      onPrimaryContainer: '#1E254B',
      bg: '#F6F6FA',
      surface: '#FFFFFF',
      surfaceAlt: '#EDEEF5',
      border: 'rgba(26, 28, 38, 0.08)',
      text: '#1A1B22',
      textMuted: '#575A69',
    },
    dark: {
      primary: '#BCC4F5',
      onPrimary: '#212A56',
      primaryContainer: '#36406E',
      onPrimaryContainer: '#E2E6FC',
      bg: '#101116',
      surface: '#181A21',
      surfaceAlt: '#21242E',
      border: 'rgba(232, 234, 246, 0.09)',
      text: '#E7E8F0',
      textMuted: '#9CA0B0',
    },
  },
  clay: {
    id: 'clay',
    label: 'Pixel Rose',
    description: 'Muted mineral terracotta-clay inspired by Pixel Rose Quartz.',
    light: {
      primary: '#864C54',
      onPrimary: '#FFFFFF',
      primaryContainer: '#F4DEE1',
      onPrimaryContainer: '#401B21',
      bg: '#F9F6F6',
      surface: '#FFFFFF',
      surfaceAlt: '#F1EBEB',
      border: 'rgba(34, 25, 26, 0.08)',
      text: '#1F1A1B',
      textMuted: '#615657',
    },
    dark: {
      primary: '#EDB5BC',
      onPrimary: '#4C2027',
      primaryContainer: '#69343C',
      onPrimaryContainer: '#F7E0E3',
      bg: '#141011',
      surface: '#1D1718',
      surfaceAlt: '#261F21',
      border: 'rgba(242, 232, 234, 0.09)',
      text: '#EFE7E8',
      textMuted: '#AA9C9E',
    },
  },
};

export function buildPixelMuiTheme(paletteId: PixelPaletteId, isDark: boolean): Theme {
  const paletteGroup = PIXEL_PALETTES[paletteId];
  const tokens = isDark ? paletteGroup.dark : paletteGroup.light;

  return createTheme({
    palette: {
      mode: isDark ? 'dark' : 'light',
      primary: {
        main: tokens.primary,
        contrastText: tokens.onPrimary,
      },
      secondary: {
        main: tokens.primaryContainer,
        contrastText: tokens.onPrimaryContainer,
      },
      error: {
        main: isDark ? '#F2B8B5' : '#B3261E',
      },
      warning: {
        main: isDark ? '#EBC67E' : '#8A5A00',
      },
      success: {
        main: isDark ? '#8CD4B1' : '#2E6A50',
      },
      background: {
        default: tokens.bg,
        paper: tokens.surface,
      },
      text: {
        primary: tokens.text,
        secondary: tokens.textMuted,
      },
      divider: tokens.border,
    },
    shape: {
      borderRadius: 16,
    },
    typography: {
      fontFamily: "'DM Sans', system-ui, -apple-system, sans-serif",
      h1: {
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
        fontWeight: 700,
        letterSpacing: '-0.025em',
      },
      h2: {
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
        fontWeight: 600,
        letterSpacing: '-0.02em',
      },
      h3: {
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
        fontWeight: 600,
        letterSpacing: '-0.015em',
      },
      h4: {
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
        fontWeight: 600,
        letterSpacing: '-0.01em',
      },
      h5: {
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
        fontWeight: 600,
      },
      h6: {
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
        fontWeight: 600,
      },
      button: {
        fontFamily: "'DM Sans', system-ui, sans-serif",
        textTransform: 'none',
        fontWeight: 600,
        letterSpacing: '0.005em',
      },
    },
    components: {
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            borderRadius: 999,
            paddingLeft: 20,
            paddingRight: 20,
            minHeight: 40,
            whiteSpace: 'nowrap',
          },
          sizeLarge: {
            minHeight: 48,
            paddingLeft: 26,
            paddingRight: 26,
          },
          sizeSmall: {
            minHeight: 36,
            paddingLeft: 14,
            paddingRight: 14,
          },
        },
      },
      MuiSwitch: {
        styleOverrides: {
          root: {
            width: 52,
            height: 32,
            padding: 0,
          },
          switchBase: {
            padding: 0,
            margin: 4,
            transitionDuration: '200ms',
            '&.Mui-checked': {
              transform: 'translateX(20px)',
              color: tokens.onPrimary,
              '& + .MuiSwitch-track': {
                backgroundColor: tokens.primary,
                opacity: 1,
                border: 0,
              },
              '& .MuiSwitch-thumb': {
                width: 24,
                height: 24,
                backgroundColor: tokens.onPrimary,
              },
            },
          },
          thumb: {
            boxSizing: 'border-box',
            width: 24,
            height: 24,
            backgroundColor: isDark ? tokens.textMuted : '#6E7570',
          },
          track: {
            borderRadius: 16,
            backgroundColor: isDark ? '#2B322E' : '#DCE2DD',
            border: `1.5px solid ${isDark ? '#66706A' : '#747D77'}`,
            opacity: 1,
            transition: 'background-color 200ms ease',
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: 28,
            backgroundImage: 'none',
            border: `1px solid ${tokens.border}`,
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            backgroundImage: 'none',
            borderColor: tokens.border,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 16,
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
    },
  });
}
