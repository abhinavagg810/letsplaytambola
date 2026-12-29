import { describe, expect, it } from 'vitest';
import { validateTicket } from '@/core';
import {
  MAX_TICKETS, clampCount, clampPerPage, cleanLine, cleanSetCode, generateSet, mulberry32, newSetCode, paginate, serial,
} from '../ticketSet';
import {
  TOTAL, calledAt, checkText, cryptoRandInt, drawNext, initialState, isFinished, latest, parseState, remaining, reset, serialise, undo,
} from '../callerState';
import type { CallerState } from '../callerState';

describe('ticket sets', () => {
  it('the same set code always gives the same tickets', () => {
    expect(generateSet('K7RQ2M', 30)).toEqual(generateSet('K7RQ2M', 30));
    expect(generateSet('k7rq-2m', 6)).toEqual(generateSet('K7RQ2M', 6));
  });

  it('a bigger set starts with the smaller one', () => {
    expect(generateSet('ABCDEF', 120).slice(0, 6)).toEqual(generateSet('ABCDEF', 6));
  });

  it('different codes give different sets', () => {
    expect(generateSet('AAAAAA', 6)).not.toEqual(generateSet('BBBBBB', 6));
  });

  it('every ticket is valid and no two tickets in a set are the same', () => {
    for (const code of ['AAAAAA', 'DIWALI', 'X', '']) {
      const set = generateSet(code, MAX_TICKETS);
      expect(set).toHaveLength(MAX_TICKETS);
      for (const t of set) expect(validateTicket(t)).toBeNull();
      expect(new Set(set.map((t) => t.flat().join(','))).size).toBe(set.length);
    }
  });

  it('a duplicate dealt by the generator is dealt again', () => {
    // A PRNG that repeats itself after a few calls would deal the same ticket twice; generateSet must still return distinct ones.
    const set = generateSet('REPEAT', 40);
    expect(new Set(set.map((t) => t.flat().join(','))).size).toBe(40);
  });

  it('limits and clean-up', () => {
    expect(clampCount(0)).toBe(1);
    expect(clampCount(500)).toBe(120);
    expect(clampCount('12')).toBe(12);
    expect(clampCount('abc')).toBe(6);
    expect(clampCount(7.4)).toBe(7);
    expect(generateSet('A', 999)).toHaveLength(120);
    expect(clampPerPage(3)).toBe(3);
    expect(clampPerPage('12')).toBe(12);
    expect(clampPerPage(5)).toBe(6);
    expect(cleanSetCode(' ab-c 12 ')).toBe('ABC12');
    expect(cleanLine('  Diwali   <b>Night</b>\n2026 ', 40)).toBe('Diwali bNight/b 2026');
    expect(cleanLine('x'.repeat(60), 40)).toHaveLength(40);
    expect(newSetCode(mulberry32(1))).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(paginate([1, 2, 3, 4, 5, 6, 7], 3)).toEqual([[1, 2, 3], [4, 5, 6], [7]]);
    expect(serial(0, 6)).toBe('01');
    expect(serial(8, 120)).toBe('009');
  });
});

describe('offline caller', () => {
  const seq = (...xs: number[]) => {
    let i = 0;
    return () => xs[i++ % xs.length];
  };

  it('draws every number exactly once, then stops', () => {
    let s = initialState();
    const rng = mulberry32(7);
    for (let i = 0; i < TOTAL; i++) s = drawNext(s, (n) => Math.floor(rng() * n));
    expect(s.called).toHaveLength(90);
    expect(new Set(s.called).size).toBe(90);
    expect(isFinished(s)).toBe(true);
    expect(drawNext(s, () => 0)).toBe(s);
    expect(remaining(s)).toEqual([]);
  });

  it('picks from the numbers left', () => {
    let s = initialState();
    s = drawNext(s, seq(0)); // 1
    s = drawNext(s, seq(0)); // 2
    s = drawNext(s, seq(87)); // the last of 88 left = 90
    expect(s.called).toEqual([1, 2, 90]);
    expect(latest(s)).toBe(90);
    expect(calledAt(s, 2)).toBe(2);
    expect(calledAt(s, 50)).toBe(0);
    // Out-of-range answers are clamped, never crash.
    expect(drawNext(initialState(), () => 999).called).toEqual([90]);
    expect(drawNext(initialState(), () => -5).called).toEqual([1]);
  });

  it('undo and reset', () => {
    let s: CallerState = { ...initialState(), called: [5, 17, 88], auto: 8, big: true };
    s = undo(s);
    expect(s.called).toEqual([5, 17]);
    expect(undo(initialState()).called).toEqual([]);
    s = reset(s);
    expect(s.called).toEqual([]);
    expect(s.auto).toBe(8);
    expect(s.big).toBe(true);
  });

  it('saved state round-trips and damaged state is cleaned', () => {
    const s = { ...initialState(), called: [3, 44, 90], auto: 10 as const, big: true };
    expect(parseState(serialise(s))).toEqual(s);
    expect(parseState('not json')).toEqual(initialState());
    expect(parseState(null)).toEqual(initialState());
    expect(parseState({ called: [1, 1, 0, 91, 2.5, '7', 45], auto: 5, big: 'yes' })).toEqual({ ...initialState(), called: [1, 45] });
  });

  it('check a number', () => {
    const s = { called: [12, 40] };
    expect(checkText(s, '40')).toBe('Yes — 40 has been called (number 2 of 2).');
    expect(checkText(s, '41')).toBe('No — 41 has not been called yet.');
    expect(checkText(s, '0')).toBe('Type a number from 1 to 90.');
    expect(checkText(s, '91')).toBe('Type a number from 1 to 90.');
    expect(checkText(s, 'abc')).toBe('Type a number from 1 to 90.');
    expect(checkText(s, ' ')).toBe('');
  });

  it('crypto draw stays in range and covers it', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const x = cryptoRandInt(7);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(7);
      seen.add(x);
    }
    expect(seen.size).toBe(7);
  });
});

describe('usage events of the tools are on the server whitelist', () => {
  it('keeps the tool events and their numbers, drops anything else', async () => {
    const { cleanEvent } = await import('@/server/insights/events');
    const now = 1_000_000;
    expect(cleanEvent({ n: 'tool_tickets_generate', d: { count: 30, perPage: 6, title: 'Diwali' } }, now)?.props).toEqual({ count: 30, perPage: 6 });
    expect(cleanEvent({ n: 'tool_tickets_print', d: { count: 120 } }, now)?.props).toEqual({ count: 120 });
    expect(cleanEvent({ n: 'tool_caller_start' }, now)?.props).toEqual({});
    expect(cleanEvent({ n: 'tool_caller_auto', d: { sec: 8 } }, now)?.props).toEqual({ sec: 8 });
    expect(cleanEvent({ n: 'tool_caller_finish', d: { called: 90 } }, now)?.props).toEqual({ called: 90 });
    expect(cleanEvent({ n: 'tool_tickets_print', d: { count: 500 } }, now)?.props).toEqual({});
    expect(cleanEvent({ n: 'page_view', d: { page: 'tool_caller' } }, now)?.props).toEqual({ page: 'tool_caller' });
    expect(cleanEvent({ n: 'page_view', d: { page: 'article' } }, now)?.props).toEqual({ page: 'article' });
  });
});
