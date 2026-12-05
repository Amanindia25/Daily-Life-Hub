/**
 * Money Management module data types.
 *
 * @typedef {'credit' | 'debit'} TransactionType
 * @typedef {'cash' | 'bank'} MoneyAccount
 *
 * @typedef {Object} Transaction
 * @property {string} id
 * @property {TransactionType} type
 * @property {number} amount
 * @property {MoneyAccount} account
 * @property {string} date                 YYYY-MM-DD
 * @property {{hour: number, minute: number}} time
 * @property {string} source               where money came from (credit)
 * @property {string} purpose              what money was spent on (debit)
 * @property {string} createdAt
 */
export {};
