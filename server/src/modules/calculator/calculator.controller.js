import { createCrudController } from '../../lib/crud.js';
import { calculatorService } from './calculator.service.js';

/** HTTP handlers for /api/calculator. */
export const calculatorController = createCrudController(calculatorService);
