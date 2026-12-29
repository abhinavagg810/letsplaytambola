// The offline number caller's state (/tambola-number-caller). Pure: randomness is passed in, nothing touches the DOM.
// Saved in the browser's localStorage under STORAGE_KEY so a refresh does not lose the game.
import { AUTO_SECONDS } from '@/core';
import type { AutoSeconds } from '@/core';

export const STORAGE_KEY = 'lpt:caller';
export const TOTAL = 90;

export interface CallerState {
  v: 1;
  /** Numbers called so far, in the order they were called. */
  called: number[];
  /** Seconds between automatic calls (the choice is remembered; auto itself always starts switched off). */
  auto: AutoSeconds;
  /** Large-text / TV mode. (The voice uses the site's own Sound on/off choice, shared with the online game.) */
  big: boolean;
}

export const initialState = (): CallerState => ({ v: 1, called: [], auto: 6, big: false });

/** Numbers not yet called, ascending. */
export function remaining(s: Pick<CallerState, 'called'>): number[] {
  const taken = new Set(s.called);
  const out: number[] = [];
  for (let n = 1; n <= TOTAL; n++) if (!taken.has(n)) out.push(n);
  return out;
}

export const isFinished = (s: Pick<CallerState, 'called'>): boolean => s.called.length >= TOTAL;
export const latest = (s: Pick<CallerState, 'called'>): number | null => s.called.at(-1) ?? null;

/**
 * Draw the next number uniformly from those left. `randInt(n)` must return an integer in [0, n).
 * Returns the same state when all 90 are out.
 */
export function drawNext(s: CallerState, randInt: (n: number) => number): CallerState {
  const left = remaining(s);
  if (!left.length) return s;
  const i = Math.min(left.length - 1, Math.max(0, Math.floor(randInt(left.length))));
  return { ...s, called: [...s.called, left[i]] };
}

/** Take back the last number. */
export function undo(s: CallerState): CallerState {
  return s.called.length ? { ...s, called: s.called.slice(0, -1) } : s;
}

/** A new game: no numbers called; the settings stay. */
export function reset(s: CallerState): CallerState {
  return { ...s, called: [] };
}

/** "Has 42 been called?" → its position (1-based) or 0. */
export function calledAt(s: Pick<CallerState, 'called'>, n: number): number {
  return s.called.indexOf(n) + 1;
}

/** A saved value back into a state; anything damaged or odd falls back to a clean start (never throws). */
export function parseState(raw: unknown): CallerState {
  const base = initialState();
  let o: unknown = raw;
  if (typeof raw === 'string') {
    try {
      o = JSON.parse(raw);
    } catch {
      return base;
    }
  }
  if (!o || typeof o !== 'object') return base;
  const r = o as Record<string, unknown>;
  const called: number[] = [];
  if (Array.isArray(r.called)) {
    const seen = new Set<number>();
    for (const n of r.called) {
      if (typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= TOTAL && !seen.has(n)) {
        seen.add(n);
        called.push(n);
      }
    }
  }
  const auto = (AUTO_SECONDS as readonly number[]).includes(r.auto as number) ? (r.auto as AutoSeconds) : base.auto;
  return { v: 1, called, auto, big: typeof r.big === 'boolean' ? r.big : base.big };
}

export const serialise = (s: CallerState): string => JSON.stringify(s);

/** Integer in [0, n) from the crypto RNG where available (rejection sampling, no modulo bias), else Math.random. */
export function cryptoRandInt(n: number): number {
  const c = globalThis.crypto;
  if (c && typeof c.getRandomValues === 'function' && n > 0) {
    const limit = Math.floor(0x100000000 / n) * n;
    const buf = new Uint32Array(1);
    for (let i = 0; i < 20; i++) {
      c.getRandomValues(buf);
      if (buf[0] < limit) return buf[0] % n;
    }
  }
  return Math.floor(Math.random() * n);
}

/** What "check a number" says. */
export function checkText(s: Pick<CallerState, 'called'>, raw: string): string {
  const t = raw.trim();
  if (!t) return '';
  const n = Number(t);
  if (!/^\d{1,2}$/.test(t) || n < 1 || n > TOTAL) return 'Type a number from 1 to 90.';
  const at = calledAt(s, n);
  return at ? `Yes — ${n} has been called (number ${at} of ${s.called.length}).` : `No — ${n} has not been called yet.`;
}
