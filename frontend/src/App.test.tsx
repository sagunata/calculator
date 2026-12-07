import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const answer = (result: number) => new Response(JSON.stringify({ result }));
const display = () => screen.getByLabelText('Calculator display').textContent;
const button = (name: string) => screen.getByRole('button', { name });

describe('calculator UI', () => {
  it('submits keypad input, records the result and allows recall and clearing history', async () => {
    const fetch = vi.fn().mockResolvedValue(answer(13));
    vi.stubGlobal('fetch', fetch);
    const user = userEvent.setup();
    render(<App/>);
    for (const key of ['8', 'Add', '5', 'Equals']) await user.click(button(key));
    await waitFor(() => expect(display()).toBe('13'));
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('/api/calculate');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({ operation: 'add', operands: [8, 5] });
    await user.click(button('All clear'));
    await waitFor(() => expect(display()).toBe('0'));
    await user.click(button('Recall 8 + 5 equals 13'));
    await waitFor(() => expect(display()).toBe('13'));
    await user.click(button('Clear history'));
    expect(await screen.findByText('No calculations yet')).toBeTruthy();
  });

  it('shows API validation errors and lets the user correct the divisor', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'Cannot divide by zero.' }), { status: 422 }))
      .mockResolvedValueOnce(answer(4));
    vi.stubGlobal('fetch', fetch);
    const user = userEvent.setup();
    render(<App/>);
    await user.keyboard('8/0{Enter}');
    expect((await screen.findByRole('alert')).textContent).toBe('Cannot divide by zero.');
    await user.keyboard('2{Enter}');
    await waitFor(() => expect(display()).toBe('4'));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ operation: 'divide', operands: [8, 2] });
  });

  it('reports a connection failure and permits retrying the same expression', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('offline')).mockResolvedValueOnce(answer(6)));
    const user = userEvent.setup();
    render(<App/>);
    await user.keyboard('2*3=');
    expect((await screen.findByRole('alert')).textContent).toContain('Cannot reach');
    await user.keyboard('=');
    await waitFor(() => expect(display()).toBe('6'));
  });

  it('exposes both scientific operations and submits unary percentages', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(answer(3)).mockResolvedValueOnce(answer(9)).mockResolvedValueOnce(answer(0.09));
    vi.stubGlobal('fetch', fetch);
    const user = userEvent.setup();
    render(<App/>);
    await user.click(button('Scientific'));
    await user.click(button('9'));
    await user.click(button('Square root'));
    await user.click(button('Power'));
    await user.click(button('2'));
    await user.click(button('Equals'));
    await user.click(button('Percent'));
    await waitFor(() => expect(display()).toBe('0.09'));
    expect(fetch.mock.calls.map(([, options]) => JSON.parse(options.body))).toEqual([
      { operation: 'sqrt', operands: [9] },
      { operation: 'power', operands: [3, 2] },
      { operation: 'percent', operands: [9] },
    ]);
  });

  it('queues later keystrokes while waiting for an intermediate result', async () => {
    let resolveFirst!: (response: Response) => void;
    const fetch = vi.fn()
      .mockImplementationOnce(() => new Promise<Response>(resolve => { resolveFirst = resolve; }))
      .mockResolvedValueOnce(answer(20));
    vi.stubGlobal('fetch', fetch);
    const user = userEvent.setup();
    render(<App/>);
    await user.keyboard('2+3*4=');
    expect(fetch).toHaveBeenCalledTimes(1);
    resolveFirst(answer(5));
    await waitFor(() => expect(display()).toBe('20'));
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ operation: 'multiply', operands: [5, 4] });
  });

  it('discards an in-flight result after all clear', async () => {
    let resolveFirst!: (response: Response) => void;
    const fetch = vi.fn().mockImplementationOnce(() => new Promise<Response>(resolve => { resolveFirst = resolve; }));
    vi.stubGlobal('fetch', fetch);
    const user = userEvent.setup();
    render(<App/>);
    await user.keyboard('2+3={Escape}7');
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
    resolveFirst(answer(5));
    await user.keyboard('8');
    await waitFor(() => expect(display()).toBe('78'));
    expect(screen.queryByRole('button', { name: /Recall/ })).toBeNull();
  });
});
