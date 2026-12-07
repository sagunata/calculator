import { describe, expect, it, vi } from 'vitest';
import { displayValue, formatNumber, initialState, keyboardAction, transition, type Calculate } from './calculator';

async function enter(keys: string[], calculate: Calculate = vi.fn()) {
  let state = initialState();
  for (const key of keys) {
    const action = keyboardAction(key);
    if (!action) throw new Error('Invalid test key: ' + key);
    state = await transition(state, action, calculate);
  }
  return state;
}

describe('calculator input', () => {
  it('allows one decimal point and editable trailing zeroes', async () => {
    const state = await enter(['.', '0', '.', '5', '0']);
    expect(displayValue(state)).toBe('0.050');
    expect(displayValue(await transition(state, { type: 'backspace' }, vi.fn()))).toBe('0.05');
  });

  it('limits typed numbers to 15 digits', async () => {
    expect((await enter(Array(20).fill('9'))).entry).toBe('999999999999999');
  });

  it('keeps finite results readable when decimal rounding would overflow', () => {
    expect(formatNumber(Number.MAX_VALUE)).toBe(String(Number.MAX_VALUE));
  });

  it('supports entering a negative right operand', async () => {
    const calculate = vi.fn().mockResolvedValue(-6);
    const pending = await enter(['3', '*']);
    const signed = await transition(pending, { type: 'sign' }, calculate);
    const entered = await transition(signed, { type: 'digit', digit: '2' }, calculate);
    const result = await transition(entered, { type: 'equals' }, calculate);
    expect(calculate).toHaveBeenCalledWith('multiply', [3, -2]);
    expect(result.entry).toBe('-6');
  });

  it('replaces an uncommitted operator and uses immediate evaluation', async () => {
    const calculate = vi.fn().mockResolvedValueOnce(5).mockResolvedValueOnce(20);
    const state = await enter(['2', '-', '+', '3', '*', '4', '='], calculate);
    expect(calculate.mock.calls).toEqual([['add', [2, 3]], ['multiply', [5, 4]]]);
    expect(state.history.map(h => h.expression)).toEqual(['5 × 4', '2 + 3']);
    expect(displayValue(state)).toBe('20');
  });

  it('keeps the full response precision for chained operations', async () => {
    const answer = 0.30000000000000004;
    const calculate = vi.fn().mockResolvedValueOnce(answer).mockResolvedValueOnce(0);
    const state = await enter(['1', '+', '2', '='], calculate);
    expect(displayValue(state)).toBe('0.3');
    const pending = await transition(state, { type: 'binary', operation: 'subtract' }, calculate);
    const entered = await transition(pending, { type: 'digit', digit: '1' }, calculate);
    await transition(entered, { type: 'equals' }, calculate);
    expect(calculate).toHaveBeenLastCalledWith('subtract', [answer, 1]);
  });

  it('evaluates a unary operation on an operand without dropping its pending operator', async () => {
    const calculate = vi.fn().mockResolvedValueOnce(4).mockResolvedValueOnce(7);
    const state = await enter(['3', '+', '1', '6', 'r', '='], calculate);
    expect(calculate.mock.calls).toEqual([['sqrt', [16]], ['add', [3, 4]]]);
    expect(displayValue(state)).toBe('7');
  });

  it('starts decimal entry afresh after a large exponential result', async () => {
    const calculate = vi.fn().mockResolvedValue(1e24);
    const state = await enter(['2', '^', '3', '=', '.', '5'], calculate);
    expect(displayValue(state)).toBe('0.5');
  });

  it('ignores unrelated keys and avoids submitting incomplete expressions', async () => {
    expect(keyboardAction('g')).toBeUndefined();
    const calculate = vi.fn();
    await enter(['1', '+', 'Enter'], calculate);
    expect(calculate).not.toHaveBeenCalled();
  });
});
