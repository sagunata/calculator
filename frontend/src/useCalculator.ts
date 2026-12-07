import { useCallback, useEffect, useRef, useState } from 'react';
import { calculate } from './api';
import { initialState, transition, type Action, type CalculatorState } from './calculator';

export function useCalculator() {
  const [state, setState] = useState(initialState);
  const current = useRef(state);
  const queue = useRef(Promise.resolve());
  const generation = useRef(0);
  const activeRequest = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);

  const cancel = useCallback(() => {
    generation.current++;
    activeRequest.current?.abort();
    activeRequest.current = null;
    queue.current = Promise.resolve();
  }, []);

  useEffect(() => cancel, [cancel]);

  const dispatch = useCallback((action: Action) => {
    if (action.type === 'clear') {
      cancel();
      setBusy(false);
    }
    const version = generation.current;
    const commit = (next: CalculatorState) => {
      if (version !== generation.current) return;
      current.current = next;
      setState(next);
    };

    // Preserve keystroke order across requests, even when an operator starts a calculation.
    queue.current = queue.current.then(async () => {
      if (version !== generation.current) return;
      try {
        const next = await transition(current.current, action, async (operation, operands) => {
          const controller = new AbortController();
          activeRequest.current = controller;
          setBusy(true);
          const timer = window.setTimeout(() => controller.abort(), 10000);
          try {
            return await calculate(operation, operands, controller.signal);
          } finally {
            window.clearTimeout(timer);
            if (version === generation.current) {
              activeRequest.current = null;
              setBusy(false);
            }
          }
        });
        commit(next);
      } catch (error) {
        commit({ ...current.current, error: error instanceof Error ? error.message : 'The calculation failed.' });
      }
    });
  }, [cancel]);

  return { state, dispatch, busy };
}
