import { createCrudRouter } from '../../lib/crud.js';
import { alarmController } from './alarm.controller.js';

/**
 * GET    /api/alarms        list
 * PUT    /api/alarms        replace whole list (app sync)
 * POST   /api/alarms        create
 * GET    /api/alarms/:id    get one
 * PATCH  /api/alarms/:id    update
 * DELETE /api/alarms/:id    delete
 */
export const alarmRoutes = createCrudRouter(alarmController);
