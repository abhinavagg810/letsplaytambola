// One article file → a typed article. Pure (no Node APIs), shared by the site (load.ts) and the content test.
import { FrontMatterError, parseFrontMatter, splitFrontMatter } from './frontmatter';
import type { FmMap, FmValue } from './frontmatter';
import { countWords, parseMarkdown, readingMinutes } from './markdown';
import type { Block } from './markdown';

/** The only tags an article may use (docs/ARTICLES.md). Order = the order of the filter chips. */
export const TAGS = {
  festivals: 'Festivals',
  'kitty-party': 'Kitty party',
  hosting: 'Hosting',
  rules: 'Rules',
  family: 'Family',
  seniors: 'Seniors',
  kids: 'Kids',
  history: 'History',
  tips: 'Tips',
  printable: 'Printable & offline',
  'game-ideas': 'Game ideas',
} as const;
export type Tag = keyof typeof TAGS;
export const TAG_IDS = Object.keys(TAGS) as Tag[];
export const isTag = (s: string): s is Tag => Object.prototype.hasOwnProperty.call(TAGS, s);
export const tagLabel = (t: Tag): string => TAGS[t];

export const AUTHOR = 'Letsplaytambola team';
export const ARTICLES_PER_PAGE = 24;
/** Words in a body: limits enforced by the content test. */
export const MIN_WORDS = 700;
export const MAX_WORDS = 2500;

/** "2026-12-29-new-year-tambola.md" */
export const FILE_NAME = /^(\d{4}-\d{2}-\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/;
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Slugs that would clash with routes under /articles. */
export const RESERVED_SLUGS = ['page', 'tag', 'rss', 'rss-xml', 'feed'];

export interface Source {
  title: string;
  url: string;
}
export interface Faq {
  q: string;
  a: string;
}

export interface Article {
  file: string;
  slug: string;
  title: string;
  description: string;
  /** YYYY-MM-DD (India time). */
  date: string;
  updated: string | null;
  tags: Tag[];
  author: string;
  sources: Source[];
  faq: Faq[];
  body: string;
  blocks: Block[];
  words: number;
  minutes: number;
}

export class ArticleError extends Error {}

/** A real calendar date written YYYY-MM-DD. */
export function isIsoDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Today's date in India (UTC+5:30, no daylight saving) as YYYY-MM-DD. */
export function istDate(ms: number): string {
  return new Date(ms + 330 * 60_000).toISOString().slice(0, 10);
}

/** "29 December 2026" */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${d} ${months[m - 1]} ${y}`;
}

const str = (v: FmValue | undefined): string => (typeof v === 'string' ? v : '');
const maps = (v: FmValue | undefined, key: string): FmMap[] => {
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.some((x) => typeof x === 'string')) throw new ArticleError(`"${key}" must be a list of key: value items`);
  return v as FmMap[];
};

/**
 * Parse one file. Throws ArticleError / FrontMatterError when the file cannot be read as an article at all; softer
 * problems (lengths, word counts, links …) are checked by validateArticle in the content test.
 */
export function parseArticle(file: string, text: string): Article {
  try {
    const { fm, body } = splitFrontMatter(text);
    const data = parseFrontMatter(fm);
    const known = new Set(['title', 'description', 'date', 'updated', 'slug', 'tags', 'author', 'sources', 'faq']);
    for (const k of Object.keys(data)) if (!known.has(k)) throw new ArticleError(`unknown front matter key "${k}"`);
    const rawTags = data.tags;
    if (rawTags !== undefined && (!Array.isArray(rawTags) || rawTags.some((t) => typeof t !== 'string'))) throw new ArticleError('"tags" must be a list like [family, tips]');
    const tags = ((rawTags as string[] | undefined) ?? []).map((t) => t.trim());
    const bad = tags.filter((t) => !isTag(t));
    if (bad.length) throw new ArticleError(`unknown tag(s): ${bad.join(', ')} — allowed: ${TAG_IDS.join(', ')}`);
    const sources = maps(data.sources, 'sources').map((s) => ({ title: s.title ?? '', url: s.url ?? '' }));
    const faq = maps(data.faq, 'faq').map((f) => ({ q: f.q ?? '', a: f.a ?? '' }));
    const blocks = parseMarkdown(body);
    const words = countWords(body);
    return {
      file,
      slug: str(data.slug),
      title: str(data.title),
      description: str(data.description),
      date: str(data.date),
      updated: str(data.updated) || null,
      tags: tags as Tag[],
      author: str(data.author),
      sources,
      faq,
      body,
      blocks,
      words,
      minutes: readingMinutes(words),
    };
  } catch (e) {
    if (e instanceof FrontMatterError || e instanceof ArticleError) throw new ArticleError(`${file}: ${e.message}`);
    throw e;
  }
}

/** The articles that are live on `today` (YYYY-MM-DD, India), newest first. A file dated in the future waits for its day. */
export function published(all: readonly Article[], today: string): Article[] {
  return all
    .filter((a) => isIsoDate(a.date) && a.date <= today)
    .sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title) : a.date < b.date ? 1 : -1));
}

/** Up to `n` other articles sharing the most tags, then the newest. */
export function related(all: readonly Article[], a: Article, n = 3): Article[] {
  return all
    .filter((x) => x.slug !== a.slug)
    .map((x) => ({ x, score: x.tags.filter((t) => a.tags.includes(t)).length }))
    .filter((r) => r.score > 0)
    .sort((p, q) => q.score - p.score || (p.x.date < q.x.date ? 1 : p.x.date > q.x.date ? -1 : 0))
    .slice(0, n)
    .map((r) => r.x);
}

/** Tags that at least one of these articles uses, in TAGS order, with counts. */
export function usedTags(all: readonly Article[]): { tag: Tag; count: number }[] {
  return TAG_IDS.map((tag) => ({ tag, count: all.filter((a) => a.tags.includes(tag)).length })).filter((t) => t.count > 0);
}

export const lastModified = (a: Article): string => a.updated && a.updated > a.date ? a.updated : a.date;
