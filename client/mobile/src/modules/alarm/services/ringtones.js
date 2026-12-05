// Bundled alarm sounds (assets/sounds). They are also registered as notification
// sounds in app.json so they can play when the app is closed.
export const RINGTONES = [
  { key: 'classic', label: 'Classic Beep', icon: 'alarm-outline', source: require('../../../../assets/sounds/classic.wav') },
  { key: 'chime', label: 'Morning Chime', icon: 'notifications-outline', source: require('../../../../assets/sounds/chime.wav') },
  { key: 'digital', label: 'Digital', icon: 'watch-outline', source: require('../../../../assets/sounds/digital.wav') },
  { key: 'gentle', label: 'Gentle Rise', icon: 'sunny-outline', source: require('../../../../assets/sounds/gentle.wav') },
  { key: 'siren', label: 'Siren', icon: 'megaphone-outline', source: require('../../../../assets/sounds/siren.wav') },
];

export const DEFAULT_RINGTONE = 'classic';

export const getRingtone = (key) => RINGTONES.find((r) => r.key === key) ?? RINGTONES[0];

// Android channel sounds can't change after creation; bump the version if a sound changes.
export const ringtoneChannelId = (key) => `alarm-v1-${key}`;
