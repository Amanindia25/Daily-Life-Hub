import { createJsonStore } from '../../services/storage';
import seed from './data/khata.json';

// Local file on the device; synced to the server's "khata" collection.
export const khataStore = createJsonStore('khata.json', seed);
