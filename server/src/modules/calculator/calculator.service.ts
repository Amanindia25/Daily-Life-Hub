import { createCrudService } from '../../lib/crud.js';
import { calculationSchema } from './calculator.schema.js';
import type { Calculation } from './calculator.types.js';

/** Business logic and data access for calculations. */
export const calculatorService = createCrudService<Calculation>({
  collection: 'calculator',
  schema: calculationSchema,
  label: 'Calculation',
});
