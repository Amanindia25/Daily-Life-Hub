import { createCrudService } from '../../lib/crud.js';
import { todoSchema } from './todo.schema.js';
import type { Todo } from './todo.types.js';

/** Business logic and data access for todos. */
export const todoService = createCrudService<Todo>({
  collection: 'todos',
  schema: todoSchema,
  label: 'Todo',
});
