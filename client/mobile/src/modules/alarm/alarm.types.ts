/** Alarm module data types. Keep client and server copies identical. */

export type AlarmType = 'daily' | 'date' | 'once';

export interface Alarm {
  id: string;
  label: string;
  type: AlarmType;
  /** 0-23 */
  hour: number;
  /** 0-59 */
  minute: number;
  /** YYYY-MM-DD, only for type 'date' */
  date: string | null;
  /** ringtone key, see the client's alarm/services/ringtones */
  ringtone: string;
  enabled: boolean;
  notificationId: string | null;
  /** ISO timestamp of the next one-time ring */
  fireAt?: string | null;
  createdAt: string;
  /** set by the server on create / update */
  updatedAt?: string;
}
