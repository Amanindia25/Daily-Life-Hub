/**
 * Auth module data types.
 *
 * @typedef {Object} User                  stored in the "users" collection
 * @property {string} id
 * @property {string} email                lower-case, unique
 * @property {string} name
 * @property {string|null} passwordHash    "scrypt$<salt hex>$<hash hex>", never returned by the API; null for Google-only accounts
 * @property {string} [googleId]           Google account id ("sub"), set once the user signs in with Google
 * @property {string} [photo]              profile picture URL from Google
 * @property {string} createdAt
 *
 * @typedef {Object} PublicUser            what the API returns
 * @property {string} id
 * @property {string} email
 * @property {string} name
 * @property {string} [photo]
 * @property {string} createdAt
 *
 * @typedef {Object} Session               stored in the "sessions" collection
 * @property {string} id                   SHA-256 of the token (the token itself is never stored)
 * @property {string} userId
 * @property {string} createdAt
 * @property {string} expiresAt
 *
 * @typedef {Object} AuthResult            response of sign up / sign in
 * @property {string} token                send as "Authorization: Bearer <token>"
 * @property {PublicUser} user
 */
export {};
