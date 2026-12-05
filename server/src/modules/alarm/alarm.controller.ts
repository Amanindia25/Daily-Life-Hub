import { createCrudController } from '../../lib/crud.js';
import { alarmService } from './alarm.service.js';

/** HTTP handlers for /api/alarms. */
export const alarmController = createCrudController(alarmService);
