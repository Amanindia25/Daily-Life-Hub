import { createCrudService } from '../../lib/crud.js';
import { alarmSchema } from './alarm.schema.js';

/** Business logic and data access for alarms. */
export const alarmService = createCrudService({
  collection: 'alarms',
  schema: alarmSchema,
  label: 'Alarm',
});
