import type { Metadata } from 'next';
import { ARTICLES_PER_PAGE } from '@/features/articles/article';
import { ArticleList } from '@/features/articles/ArticleList';
import { getArticles } from '@/features/articles/load';
import { pageMetadata } from '@/features/website/guide/meta';

export const metadata: Metadata = {
  ...pageMetadata({
    path: '/articles',
    title: 'Tambola articles: ideas, rules and party guides',
    description: 'Practical Tambola (Housie) guides for Indian families and kitty groups: festival game nights, hosting tips, rules explained simply, printable and offline play.',
  }),
  alternates: { canonical: '/articles', types: { 'application/rss+xml': '/articles/rss.xml' } },
};

/** `/articles` — newest first, 24 to a page (content/articles/*.md, read at build time). */
export default function ArticlesPage() {
  const all = getArticles();
  return <ArticleList all={all} items={all.slice(0, ARTICLES_PER_PAGE)} pages={Math.max(1, Math.ceil(all.length / ARTICLES_PER_PAGE))} />;
}
