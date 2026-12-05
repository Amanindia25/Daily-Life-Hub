import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

export const colors = {
  primary: '#6C5CE7',
  primaryDark: '#4B3BC9',
  primaryLight: '#A29BFE',
  primarySoft: '#EEEBFF',
  background: '#F5F6FB',
  card: '#FFFFFF',
  text: '#1E1E2D',
  textMuted: '#8A8CA3',
  border: '#E6E7F0',
  success: '#00B894',
  successSoft: '#E3F8F2',
  warning: '#F39C12',
  warningSoft: '#FFF4E0',
  danger: '#E84393',
  dangerSoft: '#FDE8F2',
  white: '#FFFFFF',
};

// Readonly tuple so it fits expo-linear-gradient's `colors` (at least two stops).
export const gradient = ['#6C5CE7', '#8E7CF8', '#A29BFE'] as const;

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };

export const shadow = {
  shadowColor: '#4B3BC9',
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.12,
  shadowRadius: 14,
  elevation: 4,
};

/** Any Ionicons glyph name (e.g. 'alarm-outline'). */
export type IoniconName = ComponentProps<typeof Ionicons>['name'];

/** Ionicons base names that also have an `-outline` variant (e.g. 'alarm'). */
export type IoniconBaseName = {
  [K in IoniconName]: K extends `${infer Base}-outline` ? (Base extends IoniconName ? Base : never) : never;
}[IoniconName];
