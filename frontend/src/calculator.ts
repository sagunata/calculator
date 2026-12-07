export const binarySymbols = {
  add: '+',
  subtract: '−',
  multiply: '×',
  divide: '÷',
  power: '^',
} as const;

export type BinaryOperation = keyof typeof binarySymbols;
export type UnaryOperation = 'sqrt' | 'percent';
export type Operation = BinaryOperation | UnaryOperation;
export type Calculate = (operation: Operation, operands: number[]) => Promise<number>;

export type Action =
  | { type: 'digit'; digit: string }
  | { type: 'binary'; operation: BinaryOperation }
  | { type: 'unary'; operation: UnaryOperation }
  | { type: 'recall'; item: HistoryItem }
  | { type: 'decimal' | 'sign' | 'backspace' | 'equals' | 'clear' | 'clearHistory' };

export interface HistoryItem {
  id: number;
  expression: string;
  result: number;
}

export interface CalculatorState {
  entry: string;
  phase: 'editing' | 'waiting' | 'result';
  pending: { left: number; operation: BinaryOperation } | null;
  expression: string;
  history: HistoryItem[];
  error: string;
}

export function initialState(): CalculatorState {
  return { entry: '0', phase: 'editing', pending: null, expression: '', history: [], error: '' };
}

export function formatNumber(value: number): string {
  // Round display noise while retaining the full API result for subsequent operations.
  const rounded = Number(value.toPrecision(15));
  return String(Number.isFinite(rounded) ? rounded : value);
}

export function displayValue(state: CalculatorState): string {
  return state.phase === 'editing' ? state.entry : formatNumber(Number(state.entry));
}

function pendingExpression(pending: CalculatorState['pending']): string {
  return pending ? `${formatNumber(pending.left)} ${binarySymbols[pending.operation]}` : '';
}

function edit(state: CalculatorState, entry: string): CalculatorState {
  return { ...state, entry, phase: 'editing', error: '', expression: pendingExpression(state.pending) };
}

function withResult(state: CalculatorState, expression: string, result: number): CalculatorState {
  const item = { id: (state.history[0]?.id ?? 0) + 1, expression, result };
  return {
    ...state, phase: 'result', entry: String(result), expression, error: '',
    history: [item, ...state.history].slice(0, 50),
  };
}

async function finishBinary(state: CalculatorState, calculate: Calculate): Promise<CalculatorState> {
  if (!state.pending || state.phase === 'waiting') return state;
  const { left, operation } = state.pending;
  const right = Number(state.entry);
  const result = await calculate(operation, [left, right]);
  const expression = `${pendingExpression(state.pending)} ${formatNumber(right)}`;
  return withResult({ ...state, pending: null }, expression, result);
}

export async function transition(
  state: CalculatorState, action: Action, calculate: Calculate,
): Promise<CalculatorState> {
  switch (action.type) {
    case 'digit': {
      const entry = state.phase === 'editing' && !state.error ? state.entry : '0';
      if (!/^\d$/.test(action.digit) || entry.replace(/[-.]/g, '').length >= 15) return state;
      if (entry === '0' || entry === '-0') return edit(state, entry.replace('0', action.digit));
      return edit(state, entry + action.digit);
    }
    case 'decimal': {
      const entry = state.phase === 'editing' && !state.error ? state.entry : '0';
      return entry.includes('.') ? state : edit(state, entry + '.');
    }
    case 'sign': {
      const entry = state.phase === 'waiting' ? '0' : state.entry;
      const signed = entry.startsWith('-') ? entry.slice(1) : '-' + entry;
      // Edits after a completed result start a new entry, including for exponential notation.
      if (state.phase === 'result') return { ...state, entry: signed, expression: pendingExpression(state.pending), error: '' };
      return edit(state, signed);
    }
    case 'backspace': {
      const entry = state.phase === 'waiting' ? '' : displayValue(state);
      const prefix = /e/i.test(entry) ? '' : entry.slice(0, -1);
      return edit(state, prefix && prefix !== '-' ? prefix : '0');
    }
    case 'binary': {
      const next = await finishBinary(state, calculate);
      const pending = { left: Number(next.entry), operation: action.operation };
      return { ...next, phase: 'waiting', pending, expression: pendingExpression(pending), error: '' };
    }
    case 'equals':
      return finishBinary(state, calculate);
    case 'unary': {
      const value = Number(state.entry);
      const result = await calculate(action.operation, [value]);
      const operand = formatNumber(value);
      const expression = action.operation === 'percent' ? `${operand}%` : `√(${operand})`;
      return withResult(state, expression, result);
    }
    case 'clear':
      return { ...initialState(), history: state.history };
    case 'clearHistory':
      return { ...state, history: [] };
    case 'recall':
      return {
        ...state, phase: 'result', entry: String(action.item.result), pending: null,
        expression: action.item.expression, error: '',
      };
  }
}

export function keyboardAction(key: string): Action | undefined {
  if (/^\d$/.test(key)) return { type: 'digit', digit: key };
  switch (key) {
    case '.': return { type: 'decimal' };
    case '+': return { type: 'binary', operation: 'add' };
    case '-': return { type: 'binary', operation: 'subtract' };
    case '*': return { type: 'binary', operation: 'multiply' };
    case '/': return { type: 'binary', operation: 'divide' };
    case '^': return { type: 'binary', operation: 'power' };
    case '%': return { type: 'unary', operation: 'percent' };
    case 'r': case 'R': return { type: 'unary', operation: 'sqrt' };
    case 'F9': return { type: 'sign' };
    case '=': case 'Enter': return { type: 'equals' };
    case 'Backspace': return { type: 'backspace' };
    case 'Escape': case 'Delete': return { type: 'clear' };
  }
}
