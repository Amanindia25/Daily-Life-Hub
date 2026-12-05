import { createCrudService } from '../../lib/crud.js';
import { todoSchema } from './todo.schema.js';

/** Business logic and data access for todos. */
export const todoService = createCrudService({
  collection: 'todos',
  schema: todoSchema,
  label: 'Todo',
});
