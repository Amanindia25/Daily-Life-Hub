import { createJsonStore } from '../../services/storage';
import type { Alarm } from './alarm.types';
import seed from './data/alarms.json';

// Local file on the device; synced to the server's "alarms" collection.
export const alarmStore = createJsonStore<Alarm>('alarms.json', seed);
