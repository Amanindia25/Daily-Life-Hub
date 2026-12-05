import { createJsonStore } from '../../services/storage';
import type { KhataEntry } from './lenden.types';
import seed from './data/khata.json';

// Local file on the device; synced to the server's "khata" collection.
export const khataStore = createJsonStore<KhataEntry>('khata.json', seed);
