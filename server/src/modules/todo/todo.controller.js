import { createCrudController } from '../../lib/crud.js';
import { todoService } from './todo.service.js';

/** HTTP handlers for /api/todos. */
export const todoController = createCrudController(todoService);
