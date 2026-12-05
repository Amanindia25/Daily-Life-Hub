import { badRequest } from '../utils/httpError.js';

/**
 * Minimal schema validation shared by all modules.
 *
 * A schema maps field names to rules:
 *   { type: 'string' | 'number' | 'boolean' | 'object' | 'array',
 *     required?: boolean, nullable?: boolean, enum?: any[], min?: number, max?: number,
 *     items?: schema (for arrays of objects) }
 *
 * Fields not in the schema are allowed and kept, so the app can add fields
 * without a server change. `id` is always a required string on stored items.
 */
export function validate(schema, data, { partial = false, path = '' } = {}) {
  const errors = [];
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return [`${path || 'body'} must be an object`];
  }
  for (const [field, rule] of Object.entries(schema)) {
    const key = path ? `${path}.${field}` : field;
    const value = data[field];
    if (value === undefined) {
      if (rule.required && !partial) errors.push(`${key} is required`);
      continue;
    }
    if (value === null) {
      if (!rule.nullable) errors.push(`${key} must not be null`);
      continue;
    }
    const actual = Array.isArray(value) ? 'array' : typeof value;
    if (actual !== rule.type) {
      errors.push(`${key} must be a ${rule.type}`);
      continue;
    }
    if (rule.type === 'number' && !Number.isFinite(value)) errors.push(`${key} must be a finite number`);
    if (rule.enum && !rule.enum.includes(value)) errors.push(`${key} must be one of: ${rule.enum.join(', ')}`);
    if (rule.min !== undefined && value < rule.min) errors.push(`${key} must be >= ${rule.min}`);
    if (rule.max !== undefined && value > rule.max) errors.push(`${key} must be <= ${rule.max}`);
    if (rule.type === 'array' && rule.items) {
      value.forEach((item, i) => errors.push(...validate(rule.items, item, { path: `${key}[${i}]` })));
    }
  }
  return errors;
}

/** Throw a 400 if `data` does not match `schema`. */
export function assertValid(schema, data, options) {
  const errors = validate(schema, data, options);
  if (errors.length > 0) throw badRequest('Validation failed', errors);
}
