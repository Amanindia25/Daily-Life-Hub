import { useCallback, useEffect, useState } from 'react';
import { calculatorStore } from '../store';
import { evaluate, formatNumber } from '../utils/calculator';
import { calculateAge } from '../utils/age';
import type { AgeCalculation, AgeResult, BasicCalculation, Calculation } from '../calculator.types';

/** The inputs a result is computed from. */
export type BasicCalculationInput = Pick<BasicCalculation, 'type' | 'expression'>;
export type AgeCalculationInput = Pick<AgeCalculation, 'type' | 'from' | 'to'>;
/** A new calculation (id, note, result and timestamps are added). */
export type CalculationInput = BasicCalculationInput | AgeCalculationInput;

/** Edits to a saved calculation: its inputs (for its type) and/or its note. */
export type CalculationChanges =
  | Partial<Pick<BasicCalculation, 'expression' | 'note'>>
  | Partial<Pick<AgeCalculation, 'from' | 'to' | 'note'>>;

/** Calculation history and the functions that change it. */
export interface CalculationsState {
  calculations: Calculation[];
  loading: boolean;
  /** Throws if a basic expression is invalid. */
  addCalculation: (entry: CalculationInput) => void;
  /** Recomputes the result; throws if a basic expression is invalid. */
  updateCalculation: (id: string, changes: CalculationChanges) => void;
  deleteCalculation: (id: string) => void;
  /** Deletes every calculation of one type. */
  clearCalculations: (type: Calculation['type']) => void;
}

const makeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Accepts keyboard-typed symbols (* / -) as well as the calculator's own (× ÷ −).
export const normalizeExpression = (text: string): string =>
  text.replace(/\s+/g, '').replace(/\*/g, '×').replace(/x/gi, '×').replace(/\//g, '÷').replace(/-/g, '−');

/** Result for an entry's inputs. Throws if a basic expression is invalid. */
export function computeResult(entry: BasicCalculationInput): string;
export function computeResult(entry: AgeCalculationInput): AgeResult;
export function computeResult(entry: CalculationInput): string | AgeResult;
export function computeResult(entry: CalculationInput): string | AgeResult {
  if (entry.type === 'basic') {
    const value = evaluate(entry.expression);
    if (value === null) throw new Error('Enter an expression');
    return formatNumber(value);
  }
  const a = calculateAge(entry.from, entry.to);
  return { years: a.years, months: a.months, days: a.days, totalDays: a.totalDays };
}

/** Calculation history persisted to calculator.json. */
export function useCalculations(): CalculationsState {
  const [calculations, setCalculations] = useState<Calculation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    calculatorStore.load().then((data) => {
      setCalculations(data);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!loading) calculatorStore.save(calculations);
  }, [calculations, loading]);

  const addCalculation = useCallback((entry: CalculationInput) => {
    const now = new Date().toISOString();
    // Both branches build the same object; split so the result's type follows entry.type.
    const item: Calculation =
      entry.type === 'basic'
        ? { id: makeId(), note: '', ...entry, result: computeResult(entry), createdAt: now, updatedAt: now }
        : { id: makeId(), note: '', ...entry, result: computeResult(entry), createdAt: now, updatedAt: now };
    setCalculations((prev) => [item, ...prev].slice(0, 200));
  }, []);

  const updateCalculation = useCallback((id: string, changes: CalculationChanges) => {
    setCalculations((prev) =>
      prev.map((c): Calculation => {
        if (c.id !== id) return c;
        const merged = { ...c, ...changes };
        // Both branches build the same object; split so the result's type follows merged.type.
        return merged.type === 'basic'
          ? { ...merged, result: computeResult(merged), updatedAt: new Date().toISOString() }
          : { ...merged, result: computeResult(merged), updatedAt: new Date().toISOString() };
      })
    );
  }, []);

  const deleteCalculation = useCallback((id: string) => {
    setCalculations((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const clearCalculations = useCallback((type: Calculation['type']) => {
    setCalculations((prev) => prev.filter((c) => c.type !== type));
  }, []);

  return { calculations, loading, addCalculation, updateCalculation, deleteCalculation, clearCalculations };
}
