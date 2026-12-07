import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { State } from './types';
import { makeSeed } from './data/seed';

const KEY = 'labready-demo-v1';

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as State;
  } catch {
    /* storage unavailable: start fresh */
  }
  return makeSeed();
}

interface Store {
  state: State;
  now: number;
  /** Apply a change to a copy of the state. The function receives the draft and the demo clock. */
  act: (fn: (draft: State, ctx: { now: number }) => void) => void;
  reset: () => void;
  /** Files uploaded this session (kept in memory only), by file name. */
  files: Record<string, string>;
  addFile: (name: string, url: string) => void;
}

const StoreCtx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(load);
  const [tick, setTick] = useState(Date.now());
  const [files, setFiles] = useState<Record<string, string>>({});

  useEffect(() => {
    const t = setInterval(() => setTick(Date.now()), 10000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state]);

  const now = tick + state.clockOffset;

  const act = useCallback((fn: (draft: State, ctx: { now: number }) => void) => {
    setState((prev) => {
      const draft = structuredClone(prev);
      fn(draft, { now: Date.now() + prev.clockOffset });
      return draft;
    });
    setTick(Date.now());
  }, []);

  const reset = useCallback(() => {
    setState(makeSeed());
    setFiles({});
  }, []);

  const addFile = useCallback((name: string, url: string) => setFiles((f) => ({ ...f, [name]: url })), []);

  return <StoreCtx.Provider value={{ state, now, act, reset, files, addFile }}>{children}</StoreCtx.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreCtx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
