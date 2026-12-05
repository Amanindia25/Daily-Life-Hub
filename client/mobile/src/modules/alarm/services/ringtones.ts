import type { IoniconName } from '../../../theme';
import classicSound from '../../../../assets/sounds/classic.wav';
import chimeSound from '../../../../assets/sounds/chime.wav';
import digitalSound from '../../../../assets/sounds/digital.wav';
import gentleSound from '../../../../assets/sounds/gentle.wav';
import sirenSound from '../../../../assets/sounds/siren.wav';

export interface Ringtone {
  key: string;
  label: string;
  icon: IoniconName;
  /** Bundled asset id (Metro `require` result) */
  source: number;
}

// Bundled alarm sounds (assets/sounds). They are also registered as notification
// sounds in app.json so they can play when the app is closed.
export const RINGTONES: Ringtone[] = [
  { key: 'classic', label: 'Classic Beep', icon: 'alarm-outline', source: classicSound },
  { key: 'chime', label: 'Morning Chime', icon: 'notifications-outline', source: chimeSound },
  { key: 'digital', label: 'Digital', icon: 'watch-outline', source: digitalSound },
  { key: 'gentle', label: 'Gentle Rise', icon: 'sunny-outline', source: gentleSound },
  { key: 'siren', label: 'Siren', icon: 'megaphone-outline', source: sirenSound },
];

export const DEFAULT_RINGTONE = 'classic';

export const getRingtone = (key: string | null | undefined): Ringtone =>
  RINGTONES.find((r) => r.key === key) ?? RINGTONES[0];

// Android channel sounds can't change after creation; bump the version if a sound changes.
export const ringtoneChannelId = (key: string): string => `alarm-v1-${key}`;
