/**
 * Auth module data types (mirror of server/src/modules/auth/auth.types.js).
 *
 * @typedef {Object} User
 * @property {string} id
 * @property {string} email
 * @property {string} name
 * @property {string} [photo]             profile picture (Google accounts)
 * @property {string} createdAt
 *
 * @typedef {Object} Session              saved in secure storage while signed in
 * @property {string} token               sent as "Authorization: Bearer <token>"
 * @property {User} user
 */
export {};
