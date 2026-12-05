import { createJsonStore } from '../../services/storage';
import seed from './data/todos.json';

// Local file on the device; synced to the server's "todos" collection.
export const todoStore = createJsonStore('todos.json', seed);
