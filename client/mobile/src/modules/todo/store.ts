import { createJsonStore } from '../../services/storage';
import type { Todo } from './todo.types';
import seed from './data/todos.json';

// Local file on the device; synced to the server's "todos" collection.
export const todoStore = createJsonStore<Todo>('todos.json', seed);
