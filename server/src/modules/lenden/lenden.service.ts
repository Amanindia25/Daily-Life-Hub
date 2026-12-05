import { randomUUID } from 'node:crypto';
import { createCrudService } from '../../lib/crud.js';
import type { CrudService } from '../../lib/crud.js';
import { assertValid } from '../../lib/validate.js';
import { badRequest } from '../../utils/httpError.js';
import { khataEntrySchema, settlementSchema } from './lenden.schema.js';
import type { KhataEntry } from './lenden.types.js';

const base = createCrudService<KhataEntry>({
  // Kept as "khata" so data already synced from the app keeps working.
  collection: 'khata',
  schema: khataEntrySchema,
  label: 'Khata entry',
});

/** Amount still owed on an entry after its settlements. */
export function getOutstanding(entry: KhataEntry): number {
  const paid = (entry.settlements || []).reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
  return Math.max(0, Number(entry.amount) - paid);
}

export interface LendenService extends CrudService<KhataEntry> {
  /** Record a part-payment against an entry. */
  addSettlement(userId: string, id: string, data: unknown): Promise<KhataEntry>;
}

/** Business logic and data access for Len Den (Khata) entries. */
export const lendenService: LendenService = {
  ...base,

  async create(userId, data) {
    // The JSON body parser only gives objects/arrays (or undefined for no body).
    return base.create(userId, { settlements: [], ...(typeof data === 'object' ? data : undefined) });
  },

  /** Record a part-payment against an entry. */
  async addSettlement(userId, id, data) {
    assertValid(settlementSchema, data);
    const entry = await base.getById(userId, id);
    if (data.amount <= 0) throw badRequest('Amount must be more than 0');
    if (data.amount > getOutstanding(entry)) {
      throw badRequest('The amount cannot be more than the remaining balance');
    }
    const settlement = { ...data, id: randomUUID(), createdAt: new Date().toISOString() };
    return base.update(userId, id, { settlements: [...(entry.settlements || []), settlement] });
  },
};
