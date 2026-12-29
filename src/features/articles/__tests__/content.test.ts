// Every file in content/articles must pass these checks before it is published. The daily publishing job runs
// `npm test` and must not push when this file fails. The rules: src/features/articles/validate.ts and docs/ARTICLES.md.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FILE_NAME, istDate, parseArticle } from '../article';
import type { Article } from '../article';
import { ARTICLES_DIR } from '../load';
import { SITE_ROUTES, validateArticle } from '../validate';

const today = istDate(Date.now());
const files = existsSync(ARTICLES_DIR) ? readdirSync(ARTICLES_DIR).filter((f) => !f.startsWith('.')).sort() : [];

describe('content/articles', () => {
  it('holds only YYYY-MM-DD-slug.md files', () => {
    for (const f of files) expect(FILE_NAME.test(f), `${f}: file name must be YYYY-MM-DD-slug.md`).toBe(true);
  });

  const parsed: Article[] = [];
  const errors: string[] = [];
  for (const f of files.filter((x) => x.endsWith('.md'))) {
    try {
      parsed.push(parseArticle(f, readFileSync(path.join(ARTICLES_DIR, f), 'utf8')));
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  }

  it('every file parses', () => {
    expect(errors).toEqual([]);
  });

  it('has at least one article', () => {
    expect(parsed.length).toBeGreaterThan(0);
  });

  for (const a of parsed) {
    it(`${a.file} follows the rules`, () => {
      expect(validateArticle(a, parsed, today).map((p) => `${a.file}: ${p}`)).toEqual([]);
    });
  }

  it('every page an article may link to exists in src/app', () => {
    const app = path.join(process.cwd(), 'src', 'app');
    for (const r of SITE_ROUTES) {
      const dir = path.join(app, r);
      const ok = existsSync(path.join(dir, 'page.tsx')) || existsSync(path.join(dir, 'route.ts'));
      expect(ok, `${r} has no page.tsx / route.ts`).toBe(true);
    }
  });
});
