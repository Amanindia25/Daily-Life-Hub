/**
 * Len Den (Khata) module data types.
 *
 * @typedef {'borrowed' | 'lent'} KhataType
 * @typedef {'cash' | 'online'} KhataAccount
 *
 * @typedef {Object} Settlement           a part-payment against an entry
 * @property {string} id
 * @property {number} amount
 * @property {KhataAccount} account
 * @property {string} date
 * @property {{hour: number, minute: number}} time
 * @property {string} createdAt
 *
 * @typedef {Object} KhataEntry
 * @property {string} id
 * @property {KhataType} type
 * @property {number} amount
 * @property {string} name                 the other person
 * @property {string} contact
 * @property {KhataAccount} account
 * @property {string} date
 * @property {{hour: number, minute: number}} time
 * @property {string} dueDate
 * @property {{hour: number, minute: number}} dueTime
 * @property {Settlement[]} settlements
 * @property {string} createdAt
 */
export {};
