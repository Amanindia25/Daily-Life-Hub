import { useCallback, useEffect, useState } from 'react';
import { calculatorStore } from '../services/storage';
import { evaluate, formatNumber } from '../utils/calculator';
import { calculateAge } from '../utils/age';

const makeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Accepts keyboard-typed symbols (* / -) as well as the calculator's own (× ÷ −).
export const normalizeExpression = (text) =>
  text.replace(/\s+/g, '').replace(/\*/g, '×').replace(/x/gi, '×').replace(/\//g, '÷').replace(/-/g, '−');

/** Result for an entry's inputs. Throws if a basic expression is invalid. */
export function computeResult(entry) {
  if (entry.type === 'basic') {
    const value = evaluate(entry.expression);
    if (value === null) throw new Error('Enter an expression');
    return formatNumber(value);
  }
  const a = calculateAge(entry.from, entry.to);
  return { years: a.years, months: a.months, days: a.days, totalDays: a.totalDays };
}

/** Calculation history persisted to calculator.json. */
export function useCalculations() {
  const [calculations, setCalculations] = useState([]);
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

  const addCalculation = useCallback((entry) => {
    const now = new Date().toISOString();
    const item = { id: makeId(), note: '', ...entry, result: computeResult(entry), createdAt: now, updatedAt: now };
    setCalculations((prev) => [item, ...prev].slice(0, 200));
  }, []);

  const updateCalculation = useCallback((id, changes) => {
    setCalculations((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const merged = { ...c, ...changes };
        return { ...merged, result: computeResult(merged), updatedAt: new Date().toISOString() };
      })
    );
  }, []);

  const deleteCalculation = useCallback((id) => {
    setCalculations((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const clearCalculations = useCallback((type) => {
    setCalculations((prev) => prev.filter((c) => c.type !== type));
  }, []);

  return { calculations, loading, addCalculation, updateCalculation, deleteCalculation, clearCalculations };
}
