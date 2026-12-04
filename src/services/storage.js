import { File, Paths } from 'expo-file-system';
import seedTodos from '../data/todos.json';
import seedAlarms from '../data/alarms.json';
import seedCalculations from '../data/calculator.json';
import seedMoney from '../data/money.json';
import seedKhata from '../data/khata.json';

/**
 * A tiny JSON-file store in the app's document directory.
 * On first launch the file is created from `seed`.
 */
export function createJsonStore(filename, seed = []) {
  const file = new File(Paths.document, filename);

  async function save(data) {
    try {
      if (!file.exists) file.create();
      await file.write(JSON.stringify(data, null, 2));
    } catch (error) {
      console.warn(`Failed to save ${filename}:`, error);
    }
  }

  async function load() {
    try {
      if (!file.exists) {
        await save(seed);
        return seed;
      }
      const parsed = JSON.parse((await file.text()) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.warn(`Failed to load ${filename}, using seed data:`, error);
      return seed;
    }
  }

  return { load, save };
}

// The three data files the app reads and writes (one per module).
export const todoStore = createJsonStore('todos.json', seedTodos);
export const alarmStore = createJsonStore('alarms.json', seedAlarms);
export const calculatorStore = createJsonStore('calculator.json', seedCalculations);
export const moneyStore = createJsonStore('money.json', seedMoney);
export const khataStore = createJsonStore('khata.json', seedKhata);
