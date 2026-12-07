import type { Operation } from './calculator';

export async function calculate(operation: Operation, operands: number[], signal: AbortSignal): Promise<number> {
  let response: Response;
  try {
    response = await fetch('/api/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ operation, operands }),
      signal,
    });
  } catch {
    throw new Error(signal.aborted ? 'The request timed out. Try again.' : 'Cannot reach the calculator service. Try again.');
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(typeof body?.error === 'string' ? body.error : 'The calculation failed. Try again.');
  }
  if (typeof body?.result !== 'number' || !Number.isFinite(body.result)) {
    throw new Error('The calculator service returned an invalid result.');
  }
  return body.result;
}
