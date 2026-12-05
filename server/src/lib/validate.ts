import { badRequest } from '../utils/httpError.js';
import { isRecord } from '../utils/isRecord.js';

/** The JSON type a field must have. */
export type FieldType = 'string' | 'number' | 'boolean' | 'object' | 'array';

/** The rule for one field. */
export interface Rule {
  type: FieldType;
  required?: boolean;
  nullable?: boolean;
  enum?: readonly unknown[];
  min?: number;
  max?: number;
  /** for arrays of objects */
  items?: Schema;
}

/**
 * Minimal schema validation shared by all modules.
 *
 * A schema maps field names to rules (see `Rule`).
 *
 * Fields not in the schema are allowed and kept, so the app can add fields
 * without a server change. `id` is always a required string on stored items.
 */
export type Schema = Record<string, Rule>;

export interface ValidateOptions {
  partial?: boolean;
  path?: string;
}

/** TypeScript type of a value that passed a rule's `type` check. */
interface FieldTypes {
  string: string;
  number: number;
  boolean: boolean;
  object: Record<string, unknown>;
  array: unknown[];
}
type FieldValue<R extends Rule> = FieldTypes[R['type']] | (R extends { nullable: true } ? null : never);
type RequiredKeys<S extends Schema> = { [K in keyof S]: S[K] extends { required: true } ? K : never }[keyof S];

/** The shape of data that passed `validate(schema, data)` (other fields stay `unknown`). */
export type Valid<S extends Schema> = Record<string, unknown> & {
  [K in RequiredKeys<S>]: FieldValue<S[K]>;
} & {
  [K in Exclude<keyof S, RequiredKeys<S>>]?: FieldValue<S[K]>;
};

export function validate(schema: Schema, data: unknown, { partial = false, path = '' }: ValidateOptions = {}): string[] {
  const errors: string[] = [];
  if (!isRecord(data)) {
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
    // Number() converts exactly like the `<` / `>` operators would.
    if (rule.min !== undefined && Number(value) < rule.min) errors.push(`${key} must be >= ${rule.min}`);
    if (rule.max !== undefined && Number(value) > rule.max) errors.push(`${key} must be <= ${rule.max}`);
    const items = rule.items;
    if (rule.type === 'array' && items && Array.isArray(value)) {
      value.forEach((item: unknown, i: number) => errors.push(...validate(items, item, { path: `${key}[${i}]` })));
    }
  }
  return errors;
}

/**
 * Throw a 400 if `data` does not match `schema`. With `partial`, required
 * fields may be missing, so only the field types are known afterwards.
 */
export function assertValid<S extends Schema>(
  schema: S,
  data: unknown,
  options: ValidateOptions & { partial: true }
): asserts data is Partial<Valid<S>>;
export function assertValid<S extends Schema>(
  schema: S,
  data: unknown,
  options?: ValidateOptions & { partial?: false }
): asserts data is Valid<S>;
export function assertValid(schema: Schema, data: unknown, options?: ValidateOptions): void {
  const errors = validate(schema, data, options);
  if (errors.length > 0) throw badRequest('Validation failed', errors);
}
