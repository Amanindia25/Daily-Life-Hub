import { createCrudRouter } from '../../lib/crud.js';
import { moneyController } from './money.controller.js';

/**
 * GET    /api/money        list
 * PUT    /api/money        replace whole list (app sync)
 * POST   /api/money        create
 * GET    /api/money/:id    get one
 * PATCH  /api/money/:id    update
 * DELETE /api/money/:id    delete
 */
export const moneyRoutes = createCrudRouter(moneyController);
