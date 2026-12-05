import { Router } from 'express';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { AUTH_COLLECTIONS, AUTH_INDEXES } from '../modules/auth/auth.service.js';
import { todoRoutes } from '../modules/todo/todo.routes.js';
import { alarmRoutes } from '../modules/alarm/alarm.routes.js';
import { moneyRoutes } from '../modules/money/money.routes.js';
import { lendenRoutes } from '../modules/lenden/lenden.routes.js';
import { calculatorRoutes } from '../modules/calculator/calculator.routes.js';

/** A data module: its name, API path, database collection and router. */
export interface ModuleEntry {
  name: string;
  path: string;
  collection: string;
  routes: Router;
}

/**
 * Every data module, its API path, and its database collection. All of them
 * require a signed-in user and only touch that user's data.
 * Paths match the mobile app's local file names, so its sync keeps working.
 */
export const modules: ModuleEntry[] = [
  { name: 'todo', path: 'todos', collection: 'todos', routes: todoRoutes },
  { name: 'alarm', path: 'alarms', collection: 'alarms', routes: alarmRoutes },
  { name: 'money', path: 'money', collection: 'money', routes: moneyRoutes },
  { name: 'lenden', path: 'khata', collection: 'khata', routes: lendenRoutes },
  { name: 'calculator', path: 'calculator', collection: 'calculator', routes: calculatorRoutes },
];

/** Everything the database needs to set up on start. */
export const dbCollections: string[] = [...AUTH_COLLECTIONS, ...modules.map((m) => m.collection)];
export const dbIndexes: Record<string, string[]> = AUTH_INDEXES;

export const apiRouter: Router = Router();

apiRouter.use('/auth', authRoutes);

apiRouter.get('/', (req, res) =>
  res.json({
    auth: '/api/auth',
    modules: modules.map(({ name, path }) => ({ name, path: `/api/${path}` })),
  })
);

for (const { path, routes } of modules) {
  apiRouter.use(`/${path}`, routes);
}
