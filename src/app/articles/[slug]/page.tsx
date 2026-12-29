import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { related } from '@/features/articles/article';
import { ArticleView } from '@/features/articles/ArticleView';
import { getArticle, getArticles } from '@/features/articles/load';
import { articleMetadata } from '@/features/articles/meta';

/** Every page here is made at build time; an unknown address waits for its (404) result instead of a fallback shell. */
export const ensureStatic = 'navigation';

export function generateStaticParams(): { slug: string }[] {
  const all = getArticles().map((a) => ({ slug: a.slug }));
  // Cache Components needs at least one entry; an unknown slug renders the 404.
  return all.length ? all : [{ slug: 'none' }];
}

export async function generateMetadata({ params }: PageProps<'/articles/[slug]'>): Promise<Metadata> {
  const a = getArticle((await params).slug);
  return a ? articleMetadata(a) : { title: 'Page not found', robots: { index: false } };
}

/** `/articles/SLUG` — one article (content/articles/DATE-SLUG.md), prerendered at build time. */
export default async function ArticlePage({ params }: PageProps<'/articles/[slug]'>) {
  const a = getArticle((await params).slug);
  if (!a) notFound();
  return <ArticleView a={a} related={related(getArticles(), a)} />;
}
