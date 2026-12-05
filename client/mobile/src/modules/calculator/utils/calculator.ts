// Safe expression evaluation for the basic calculator (no eval).
export type Operator = '+' | '−' | '×' | '÷' | '%';
/** A parsed number or an operator. */
type Token = number | Operator;

export const OPERATORS: readonly Operator[] = ['+', '−', '×', '÷', '%'];
const OPERATOR_STRINGS: readonly string[] = OPERATORS;
const PRECEDENCE: Record<Operator, number> = { '+': 1, '−': 1, '×': 2, '÷': 2, '%': 2 };

export const isOperator = (ch: unknown): ch is Operator => typeof ch === 'string' && OPERATOR_STRINGS.includes(ch);

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let num = '';
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    const prev = tokens[tokens.length - 1];
    // A minus at the start or right after an operator is a sign, not subtraction.
    const isSign = ch === '−' && num === '' && (tokens.length === 0 || isOperator(prev));
    if (/[0-9.]/.test(ch) || isSign) {
      num += isSign ? '-' : ch;
    } else if (isOperator(ch)) {
      if (num !== '') tokens.push(parseFloat(num));
      num = '';
      tokens.push(ch);
    }
  }
  if (num !== '' && num !== '-') tokens.push(parseFloat(num));
  // Drop a trailing operator so "5+" previews as 5.
  while (tokens.length && isOperator(tokens[tokens.length - 1])) tokens.pop();
  return tokens;
}

function apply(a: number, b: number, op: Operator): number {
  switch (op) {
    case '+': return a + b;
    case '−': return a - b;
    case '×': return a * b;
    case '÷':
      if (b === 0) throw new Error('Cannot divide by zero');
      return a / b;
    case '%':
      if (b === 0) throw new Error('Cannot divide by zero');
      return a % b;
    default: throw new Error('Unknown operator');
  }
}

/** Evaluates e.g. "12+3×4%5" with standard precedence. Throws on invalid input. */
export function evaluate(expr: string): number | null {
  const tokens = tokenize(expr);
  if (tokens.length === 0) return null;
  const values: number[] = [];
  const ops: Operator[] = [];
  const reduce = () => {
    // A missing operand (e.g. "×5") is undefined, which arithmetic treats as NaN.
    const b = values.pop() ?? NaN;
    const a = values.pop() ?? NaN;
    // Non-null: reduce() only runs while ops is non-empty.
    values.push(apply(a, b, ops.pop()!));
  };
  for (const t of tokens) {
    if (typeof t === 'number') {
      if (Number.isNaN(t)) throw new Error('Invalid number');
      values.push(t);
    } else {
      while (ops.length && PRECEDENCE[ops[ops.length - 1]] >= PRECEDENCE[t]) reduce();
      ops.push(t);
    }
  }
  while (ops.length) reduce();
  const result = values[0];
  if (!Number.isFinite(result)) throw new Error('Result too large');
  return result;
}

export function formatNumber(n: number | null | undefined): string {
  if (n === null || n === undefined) return '';
  const clean = parseFloat(n.toPrecision(12));
  if (Math.abs(clean) >= 1e15 || (Math.abs(clean) < 1e-9 && clean !== 0)) return clean.toExponential(6);
  return String(clean);
}
