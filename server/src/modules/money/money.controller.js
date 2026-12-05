import { createCrudController } from '../../lib/crud.js';
import { moneyService } from './money.service.js';

/** HTTP handlers for /api/money. */
export const moneyController = createCrudController(moneyService);
