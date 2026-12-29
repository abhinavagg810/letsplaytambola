// Reads content/articles/*.md at BUILD time (every article page is prerendered). Server only.
// "Today" is the build date in India, set once in next.config.ts (LPT_BUILD_DATE), so a file dated tomorrow is not
// published by today's build. The daily job writes today's date only; this is the second safety net.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { FILE_NAME, istDate, parseArticle, published } from './article';
import type { Article, Tag } from './article';

// `turbopackIgnore`: the folder is not code; tracing is handled by outputFileTracingIncludes in next.config.ts.
export const ARTICLES_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), 'content', 'articles');

/** Every article file, parsed (published or not). Throws on a file that cannot be parsed — the build must fail loudly. */
export function readAllArticles(dir = ARTICLES_DIR): Article[] {
  let names: string[];
  try {
    names = readdirSync(dir);
  } catch {
    return [];
  }
  return names
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => {
      if (!FILE_NAME.test(f)) throw new Error(`content/articles/${f}: file name must be YYYY-MM-DD-slug.md`);
      return parseArticle(f, readFileSync(path.join(dir, f), 'utf8'));
    });
}

/** The build's date in India. */
export function buildDate(): string {
  return process.env.LPT_BUILD_DATE || istDate(Date.now());
}

let cache: Article[] | null = null;

/** The published articles, newest first. */
export function getArticles(): Article[] {
  cache ??= published(readAllArticles(), buildDate());
  return cache;
}

export function getArticle(slug: string): Article | null {
  return getArticles().find((a) => a.slug === slug) ?? null;
}

export function articlesWithTag(tag: Tag): Article[] {
  return getArticles().filter((a) => a.tags.includes(tag));
}
