import { createCrudRouter } from '../../lib/crud.js';
import { calculatorController } from './calculator.controller.js';

/**
 * GET    /api/calculator        list
 * PUT    /api/calculator        replace whole list (app sync)
 * POST   /api/calculator        create
 * GET    /api/calculator/:id    get one
 * PATCH  /api/calculator/:id    update
 * DELETE /api/calculator/:id    delete
 */
export const calculatorRoutes = createCrudRouter(calculatorController);
