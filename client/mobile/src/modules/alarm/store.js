import { createJsonStore } from '../../services/storage';
import seed from './data/alarms.json';

// Local file on the device; synced to the server's "alarms" collection.
export const alarmStore = createJsonStore('alarms.json', seed);
