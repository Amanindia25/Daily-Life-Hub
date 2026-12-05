import { createCrudService } from '../../lib/crud.js';
import { calculationSchema } from './calculator.schema.js';

/** Business logic and data access for calculations. */
export const calculatorService = createCrudService({
  collection: 'calculator',
  schema: calculationSchema,
  label: 'Calculation',
});
