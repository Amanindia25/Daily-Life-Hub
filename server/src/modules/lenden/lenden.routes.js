import { createCrudRouter } from '../../lib/crud.js';
import { lendenController } from './lenden.controller.js';

/**
 * GET    /api/khata                     list
 * PUT    /api/khata                     replace whole list (app sync)
 * POST   /api/khata                     create
 * GET    /api/khata/:id                 get one
 * PATCH  /api/khata/:id                 update
 * DELETE /api/khata/:id                 delete
 * POST   /api/khata/:id/settlements     record a part-payment
 */
export const lendenRoutes = createCrudRouter(lendenController);
lendenRoutes.post('/:id/settlements', lendenController.addSettlement);
