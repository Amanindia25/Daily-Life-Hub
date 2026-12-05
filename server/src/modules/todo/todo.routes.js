import { createCrudRouter } from '../../lib/crud.js';
import { todoController } from './todo.controller.js';

/**
 * GET    /api/todos        list
 * PUT    /api/todos        replace whole list (app sync)
 * POST   /api/todos        create
 * GET    /api/todos/:id    get one
 * PATCH  /api/todos/:id    update
 * DELETE /api/todos/:id    delete
 */
export const todoRoutes = createCrudRouter(todoController);
