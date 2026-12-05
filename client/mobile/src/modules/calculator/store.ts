import { createJsonStore } from '../../services/storage';
import type { Calculation } from './calculator.types';
import seed from './data/calculator.json';

// Local file on the device; synced to the server's "calculator" collection.
export const calculatorStore = createJsonStore<Calculation>('calculator.json', seed);
