/** Calculator module data types. Keep client and server copies identical. */

export interface AgeResult {
  years: number;
  months: number;
  days: number;
  totalDays: number;
}

export interface BasicCalculation {
  id: string;
  type: 'basic';
  expression: string;
  result: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface AgeCalculation {
  id: string;
  type: 'age';
  /** YYYY-MM-DD */
  from: string;
  /** YYYY-MM-DD */
  to: string;
  result: AgeResult;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export type Calculation = BasicCalculation | AgeCalculation;
