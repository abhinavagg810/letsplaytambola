// Printable ticket sets for /tambola-ticket-generator. Pure: no DOM, no Node APIs.
// A set is reproducible: the same "set code" and count always give the same tickets (seeded PRNG → the real genTicket).
import { genTicket, validateTicket } from '@/core';
import type { Ticket } from '@/core';

export const MIN_TICKETS = 1;
export const MAX_TICKETS = 120;
export const DEFAULT_TICKETS = 6;
export const PER_PAGE_OPTIONS = [3, 6, 12] as const;
export type PerPage = (typeof PER_PAGE_OPTIONS)[number];
export const DEFAULT_PER_PAGE: PerPage = 6;
export const MAX_TITLE_LENGTH = 40;
export const MAX_HOST_LENGTH = 24;
/** Set codes: 6 characters from an alphabet without look-alikes (no O/0, I/1/L). */
export const SET_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const SET_CODE_LENGTH = 6;

/** mulberry32: small, fast, good enough for dealing tickets; fully determined by its 32-bit seed. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a hash of a string → a 32-bit seed. */
export function seedFrom(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** "  ab-c 12 " → "ABC12" (only letters of the set-code alphabet, upper case, at most 12 characters). '' when nothing usable. */
export function cleanSetCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
}

/** A fresh random set code. `rand` returns 0 ≤ x < 1 (crypto-based in the browser). */
export function newSetCode(rand: () => number): string {
  let s = '';
  for (let i = 0; i < SET_CODE_LENGTH; i++) s += SET_CODE_ALPHABET[Math.min(SET_CODE_ALPHABET.length - 1, Math.floor(rand() * SET_CODE_ALPHABET.length))];
  return s;
}

/** Whole number in [MIN_TICKETS, MAX_TICKETS]; anything odd → the default. */
export function clampCount(raw: unknown): number {
  const n = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw.trim()) : NaN;
  if (!Number.isFinite(n)) return DEFAULT_TICKETS;
  return Math.min(MAX_TICKETS, Math.max(MIN_TICKETS, Math.round(n)));
}

export function clampPerPage(raw: unknown): PerPage {
  const n = Number(raw);
  return (PER_PAGE_OPTIONS as readonly number[]).includes(n) ? (n as PerPage) : DEFAULT_PER_PAGE;
}

/**
 * Plain text for the title / host lines: control characters and angle brackets removed, spaces tidied, cut to `max`.
 * (React escapes text anyway; this keeps the printout tidy.)
 */
export function cleanLine(raw: unknown, max: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max).trim();
}

const key = (t: Ticket): string => t.flat().join(',');

/**
 * Deal `count` valid, all-different tickets for a set code. Deterministic: the same (code, count) always gives the same
 * list, and a bigger count only adds tickets at the end (ticket 5 of a set of 6 is ticket 5 of the same set of 30).
 */
export function generateSet(code: string, count: number): Ticket[] {
  const n = clampCount(count);
  const rng = mulberry32(seedFrom(`lpt-tickets:${cleanSetCode(code) || 'DEFAULT'}`));
  const seen = new Set<string>();
  const out: Ticket[] = [];
  while (out.length < n) {
    const t = genTicket(rng);
    const k = key(t);
    // A repeat (astronomically unlikely) or an invalid ticket is simply dealt again.
    if (seen.has(k) || validateTicket(t) !== null) continue;
    seen.add(k);
    out.push(t);
  }
  return out;
}

/** Split into printed pages. */
export function paginate<T>(items: readonly T[], perPage: number): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += perPage) pages.push(items.slice(i, i + perPage));
  return pages;
}

/** "Ticket 7 · Set K7RQ2M" style serial: 3 digits when the set has 100+ tickets. */
export function serial(i: number, total: number): string {
  return String(i + 1).padStart(total >= 100 ? 3 : 2, '0');
}
