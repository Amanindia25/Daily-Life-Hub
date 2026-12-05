/**
 * Todo module data types.
 *
 * @typedef {'low' | 'medium' | 'high'} TodoPriority
 * @typedef {'en' | 'hi'} TodoLanguage
 *
 * @typedef {Object} Todo
 * @property {string} id
 * @property {string} title
 * @property {string} description
 * @property {string} dueDate              YYYY-MM-DD
 * @property {{hour: number, minute: number} | null} [dueTime]
 * @property {TodoLanguage} [language]
 * @property {TodoPriority} [priority]
 * @property {boolean} completed
 * @property {boolean} [reminderEnabled]
 * @property {number} [reminderHour]
 * @property {number} [reminderMinute]
 * @property {string | null} [reminderNotificationId]
 * @property {string} createdAt            ISO timestamp
 * @property {string} updatedAt            ISO timestamp
 */
export {};
