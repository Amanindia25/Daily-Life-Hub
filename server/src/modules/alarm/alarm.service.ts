import { createCrudService } from '../../lib/crud.js';
import { alarmSchema } from './alarm.schema.js';
import type { Alarm } from './alarm.types.js';

/** Business logic and data access for alarms. */
export const alarmService = createCrudService<Alarm>({
  collection: 'alarms',
  schema: alarmSchema,
  label: 'Alarm',
});
