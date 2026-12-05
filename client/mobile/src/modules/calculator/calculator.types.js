/**
 * Calculator module data types.
 *
 * @typedef {Object} AgeResult
 * @property {number} years
 * @property {number} months
 * @property {number} days
 * @property {number} totalDays
 *
 * @typedef {Object} BasicCalculation
 * @property {string} id
 * @property {'basic'} type
 * @property {string} expression
 * @property {string} result
 * @property {string} note
 * @property {string} createdAt
 * @property {string} updatedAt
 *
 * @typedef {Object} AgeCalculation
 * @property {string} id
 * @property {'age'} type
 * @property {string} from                 YYYY-MM-DD
 * @property {string} to                   YYYY-MM-DD
 * @property {AgeResult} result
 * @property {string} note
 * @property {string} createdAt
 * @property {string} updatedAt
 *
 * @typedef {BasicCalculation | AgeCalculation} Calculation
 */
export {};
