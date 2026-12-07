import { useEffect, useRef, useState, type ReactNode } from 'react';
import { displayValue, formatNumber, keyboardAction, type Action, type CalculatorState } from './calculator';
import { Icon } from './Icon';
import { useCalculator } from './useCalculator';

interface Key {
  label: string;
  face: ReactNode;
  kind: 'number' | 'function' | 'operator' | 'equals';
  action: Action;
}

const digit = (n: string): Key => ({ label: n, face: n, kind: 'number', action: { type: 'digit', digit: n } });
const keypad: Key[] = [
  { label: 'All clear', face: 'AC', kind: 'function', action: { type: 'clear' } },
  { label: 'Change sign', face: '±', kind: 'function', action: { type: 'sign' } },
  { label: 'Percent', face: '%', kind: 'function', action: { type: 'unary', operation: 'percent' } },
  { label: 'Divide', face: '÷', kind: 'operator', action: { type: 'binary', operation: 'divide' } },
  digit('7'), digit('8'), digit('9'),
  { label: 'Multiply', face: '×', kind: 'operator', action: { type: 'binary', operation: 'multiply' } },
  digit('4'), digit('5'), digit('6'),
  { label: 'Subtract', face: '−', kind: 'operator', action: { type: 'binary', operation: 'subtract' } },
  digit('1'), digit('2'), digit('3'),
  { label: 'Add', face: '+', kind: 'operator', action: { type: 'binary', operation: 'add' } },
  { label: 'Backspace', face: <Icon name="backspace"/>, kind: 'function', action: { type: 'backspace' } },
  digit('0'),
  { label: 'Decimal point', face: '.', kind: 'number', action: { type: 'decimal' } },
  { label: 'Equals', face: '=', kind: 'equals', action: { type: 'equals' } },
];

const shortcuts = [
  ['Enter a number', ['0–9', '.']],
  ['Basic operations', ['+', '−', '*', '/']],
  ['Power, square root, percent', ['^', 'R', '%']],
  ['Change sign', ['F9']],
  ['Calculate', ['Enter', '=']],
  ['Delete last digit', ['Backspace']],
  ['All clear', ['Esc', 'Delete']],
] as const;

function Display({ state, busy }: { state: CalculatorState; busy: boolean }) {
  const [feedback, setFeedback] = useState('');
  const value = displayValue(state);
  useEffect(() => {
    if (!feedback) return;
    const timeout = window.setTimeout(() => setFeedback(''), 1800);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback('Copied');
    } catch {
      setFeedback('Copy unavailable');
    }
  }

  const size = [
    value.length > 8 && 'is-medium',
    value.length > 12 && 'is-long',
    value.length > 18 && 'is-extra-long',
  ].filter(Boolean).join(' ');
  return <div className="display" aria-busy={busy}>
    <div className="display-toolbar">
      <span className="display-label">{busy ? 'Calculating…' : 'Display'}</span>
      <button type="button" className="copy-button" onClick={copy} aria-label="Copy displayed value"
        data-copied={feedback === 'Copied'} title="Copy displayed value">
        {feedback && <span role="status">{feedback}</span>}
        <Icon name={feedback === 'Copied' ? 'check' : 'copy'}/>
      </button>
    </div>
    <div className="display-values">
      <div className="expression">{state.expression}{state.phase === 'result' && state.expression ? ' =' : ''}</div>
      <output className={`display-value ${size}`} aria-label="Calculator display">{value}</output>
    </div>
    {state.error && <div className="display-error" role="alert">{state.error}</div>}
  </div>;
}

function History({ state, dispatch }: { state: CalculatorState; dispatch: (action: Action) => void }) {
  return <aside className="history-card" aria-labelledby="history-heading">
    <div className="history-header">
      <div className="history-title">
        <span className="history-icon"><Icon name="history"/></span>
        <h2 id="history-heading">History</h2>
      </div>
      <button type="button" className="clear-history" disabled={!state.history.length} aria-label="Clear history"
        onClick={() => dispatch({ type: 'clearHistory' })}>Clear</button>
    </div>
    {state.history.length === 0
      ? <div className="history-empty">
          <span className="empty-icon"><Icon name="receipt"/></span>
          <h3>No calculations yet</h3>
          <p>Your calculations will appear here.</p>
        </div>
      : <ol className="history-list">{state.history.map(item => <li key={item.id}>
          <button type="button" className="history-entry"
            aria-label={`Recall ${item.expression} equals ${formatNumber(item.result)}`}
            onClick={() => dispatch({ type: 'recall', item })}>
            <span className="history-expression">{item.expression}</span>
            <span className="history-result">= {formatNumber(item.result)}</span>
          </button>
        </li>)}</ol>}
  </aside>;
}

export default function App() {
  const { state, dispatch, busy } = useCalculator();
  const [scientific, setScientific] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let navigatingButtons = false;
    const onPointer = () => { navigatingButtons = false; };
    function onKey(event: KeyboardEvent) {
      if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing || dialog.current?.open) return;
      if (event.key === 'Tab') {
        navigatingButtons = true;
        return;
      }
      const insideButton = event.target instanceof Element ? event.target.closest('button') : null;
      if (event.key === 'Enter' && navigatingButtons && insideButton) return;
      const action = keyboardAction(event.key);
      if (action) {
        navigatingButtons = false;
        event.preventDefault();
        dispatch(action);
      }
    }
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [dispatch]);

  return <div className="app-shell">
    <header className="site-header">
      <div className="header-inner">
        <div className="brand"><span className="brand-mark"><Icon name="calculator"/></span><span>Tally</span></div>
        <button type="button" className="shortcuts-button" onClick={() => dialog.current?.showModal()}>
          <Icon name="keyboard"/><span>Keyboard shortcuts</span>
        </button>
      </div>
    </header>
    <main className="workspace">
      <section className="calculator-card" aria-labelledby="calculator-heading">
        <div className="calculator-heading">
          <h1 id="calculator-heading">Calculator</h1>
          <div className="mode-switch" role="group" aria-label="Calculator mode">
            <button type="button" className="mode-button" aria-pressed={!scientific}
              onClick={() => setScientific(false)}>Standard</button>
            <button type="button" className="mode-button" aria-pressed={scientific}
              onClick={() => setScientific(true)}>Scientific</button>
          </div>
        </div>
        <Display state={state} busy={busy}/>
        {scientific && <div className="scientific-row">
          <button type="button" className="key key-function" aria-label="Power"
            onClick={() => dispatch({ type: 'binary', operation: 'power' })}>x<sup>y</sup></button>
          <button type="button" className="key key-function" aria-label="Square root"
            onClick={() => dispatch({ type: 'unary', operation: 'sqrt' })}>√x</button>
        </div>}
        <div className="keypad">
          {keypad.map(key => <button key={key.label} type="button" aria-label={key.label}
            className={`key key-${key.kind}${key.action.type === 'backspace' ? ' key-backspace' : ''}`}
            onClick={() => dispatch(key.action)}>{key.face}</button>)}
        </div>
        <div className="keyboard-hint"><Icon name="keyboard"/><span>Type a calculation and press <kbd>Enter</kbd> for the result.</span></div>
      </section>
      <History state={state} dispatch={dispatch}/>
    </main>
    <dialog ref={dialog} className="shortcut-dialog" aria-labelledby="shortcuts-heading">
      <div className="dialog-heading"><h2 id="shortcuts-heading">Keyboard shortcuts</h2>
        <button type="button" className="dialog-close" aria-label="Close shortcuts" onClick={() => dialog.current?.close()}>
          <Icon name="close"/>
        </button>
      </div>
      <dl className="shortcut-list">{shortcuts.map(([label, keys]) => <div key={label}>
        <dt>{label}</dt><dd>{keys.map(key => <kbd key={key}>{key}</kbd>)}</dd>
      </div>)}</dl>
    </dialog>
  </div>;
}
