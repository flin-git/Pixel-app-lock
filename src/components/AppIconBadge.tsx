import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import AccountBalanceWalletRoundedIcon from '@mui/icons-material/AccountBalanceWalletRounded';
import AccountBalanceRoundedIcon from '@mui/icons-material/AccountBalanceRounded';
import PhotoLibraryRoundedIcon from '@mui/icons-material/PhotoLibraryRounded';
import KeyRoundedIcon from '@mui/icons-material/KeyRounded';
import SmsRoundedIcon from '@mui/icons-material/SmsRounded';
import SecurityRoundedIcon from '@mui/icons-material/SecurityRounded';
import MailRoundedIcon from '@mui/icons-material/MailRounded';
import CloudRoundedIcon from '@mui/icons-material/CloudRounded';
import FolderRoundedIcon from '@mui/icons-material/FolderRounded';
import ChatRoundedIcon from '@mui/icons-material/ChatRounded';
import PublicRoundedIcon from '@mui/icons-material/PublicRounded';
import PhotoCameraRoundedIcon from '@mui/icons-material/PhotoCameraRounded';
import MicRoundedIcon from '@mui/icons-material/MicRounded';
import PasswordRoundedIcon from '@mui/icons-material/PasswordRounded';
import AppsRoundedIcon from '@mui/icons-material/AppsRounded';
import CalculateRoundedIcon from '@mui/icons-material/CalculateRounded';
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded';
import ExploreRoundedIcon from '@mui/icons-material/ExploreRounded';
import WbSunnyRoundedIcon from '@mui/icons-material/WbSunnyRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import type { DisguiseId } from '../types/security';

export function AppIconBadge({
  iconKey,
  color,
  size = 42,
}: {
  iconKey: string;
  color: string;
  size?: number;
}) {
  const iconSx = { fontSize: Math.round(size * 0.52), color: '#FFFFFF' };

  const renderGlyph = () => {
    switch (iconKey) {
      case 'settings':
        return <SettingsRoundedIcon sx={iconSx} />;
      case 'store':
        return <StorefrontRoundedIcon sx={iconSx} />;
      case 'wallet':
        return <AccountBalanceWalletRoundedIcon sx={iconSx} />;
      case 'bank':
        return <AccountBalanceRoundedIcon sx={iconSx} />;
      case 'photos':
        return <PhotoLibraryRoundedIcon sx={iconSx} />;
      case 'key':
        return <KeyRoundedIcon sx={iconSx} />;
      case 'messages':
        return <SmsRoundedIcon sx={iconSx} />;
      case 'shield':
        return <SecurityRoundedIcon sx={iconSx} />;
      case 'mail':
        return <MailRoundedIcon sx={iconSx} />;
      case 'drive':
        return <CloudRoundedIcon sx={iconSx} />;
      case 'files':
        return <FolderRoundedIcon sx={iconSx} />;
      case 'chat':
        return <ChatRoundedIcon sx={iconSx} />;
      case 'browser':
        return <PublicRoundedIcon sx={iconSx} />;
      case 'camera':
        return <PhotoCameraRoundedIcon sx={iconSx} />;
      case 'mic':
        return <MicRoundedIcon sx={iconSx} />;
      case 'password':
        return <PasswordRoundedIcon sx={iconSx} />;
      default:
        return <AppsRoundedIcon sx={iconSx} />;
    }
  };

  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-2xl"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
      }}
      aria-hidden="true"
    >
      {renderGlyph()}
    </div>
  );
}

export function BrandDisguiseMark({
  disguise,
  size = 36,
  bgColor,
  fgColor,
}: {
  disguise: DisguiseId;
  size?: number;
  bgColor: string;
  fgColor: string;
}) {
  const iconSx = { fontSize: Math.round(size * 0.56), color: fgColor };
  const icon = (() => {
    switch (disguise) {
      case 'calculator':
        return <CalculateRoundedIcon sx={iconSx} />;
      case 'notes':
        return <EditNoteRoundedIcon sx={iconSx} />;
      case 'compass':
        return <ExploreRoundedIcon sx={iconSx} />;
      case 'weather':
        return <WbSunnyRoundedIcon sx={iconSx} />;
      default:
        return <LockRoundedIcon sx={iconSx} />;
    }
  })();

  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-[12px]"
      style={{ width: size, height: size, backgroundColor: bgColor }}
      aria-hidden="true"
    >
      {icon}
    </div>
  );
}
