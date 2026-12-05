import { createJsonStore } from '../../services/storage';
import seed from './data/calculator.json';

// Local file on the device; synced to the server's "calculator" collection.
export const calculatorStore = createJsonStore('calculator.json', seed);
