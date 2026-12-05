/**
 * Alarm module data types.
 *
 * @typedef {'daily' | 'date' | 'once'} AlarmType
 *
 * @typedef {Object} Alarm
 * @property {string} id
 * @property {string} label
 * @property {AlarmType} type
 * @property {number} hour                 0-23
 * @property {number} minute               0-59
 * @property {string | null} date          YYYY-MM-DD, only for type 'date'
 * @property {string} ringtone             ringtone key, see services/ringtones.js
 * @property {boolean} enabled
 * @property {string | null} notificationId
 * @property {string | null} [fireAt]      ISO timestamp of the next one-time ring
 * @property {string} createdAt
 */
export {};
