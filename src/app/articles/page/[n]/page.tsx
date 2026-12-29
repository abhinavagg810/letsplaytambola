import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ARTICLES_PER_PAGE } from '@/features/articles/article';
import { ArticleList } from '@/features/articles/ArticleList';
import { getArticles } from '@/features/articles/load';
import { pageMetadata } from '@/features/website/guide/meta';

const pageCount = (): number => Math.max(1, Math.ceil(getArticles().length / ARTICLES_PER_PAGE));
/** "2" … the last page; page 1 is /articles itself. Anything else is not a page. */
const pageOf = (n: string): number | null => (/^[1-9]\d{0,3}$/.test(n) && Number(n) >= 2 && Number(n) <= pageCount() ? Number(n) : null);

/** Every page here is made at build time; an unknown address waits for its (404) result instead of a fallback shell. */
export const ensureStatic = 'navigation';

export function generateStaticParams(): { n: string }[] {
  const pages = Array.from({ length: pageCount() - 1 }, (_, i) => ({ n: String(i + 2) }));
  // Cache Components needs at least one entry; with a single page "2" renders the 404.
  return pages.length ? pages : [{ n: '2' }];
}

export async function generateMetadata({ params }: PageProps<'/articles/page/[n]'>): Promise<Metadata> {
  const page = pageOf((await params).n);
  if (!page) return { title: 'Page not found', robots: { index: false } };
  return pageMetadata({ path: `/articles/page/${page}`, title: `Tambola articles — page ${page}`, description: `Page ${page} of our Tambola (Housie) articles: festival game nights, kitty party ideas, hosting tips, rules explained simply, printable and offline play.` });
}

/** `/articles/page/N` — older articles, 24 to a page. */
export default async function ArticlesPaged({ params }: PageProps<'/articles/page/[n]'>) {
  const page = pageOf((await params).n);
  if (!page) notFound();
  const all = getArticles();
  return <ArticleList all={all} items={all.slice((page - 1) * ARTICLES_PER_PAGE, page * ARTICLES_PER_PAGE)} page={page} pages={pageCount()} />;
}
