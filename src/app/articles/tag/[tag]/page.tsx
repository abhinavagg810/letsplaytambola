import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isTag, tagLabel, usedTags } from '@/features/articles/article';
import type { Tag } from '@/features/articles/article';
import { ArticleList } from '@/features/articles/ArticleList';
import { articlesWithTag, getArticles } from '@/features/articles/load';
import { pageMetadata } from '@/features/website/guide/meta';

/** A tag with at least one published article; anything else is not a page. */
const tagOf = (raw: string): Tag | null => (isTag(raw) && articlesWithTag(raw).length ? raw : null);

/** Every page here is made at build time; an unknown address waits for its (404) result instead of a fallback shell. */
export const ensureStatic = 'navigation';

export function generateStaticParams(): { tag: string }[] {
  const tags = usedTags(getArticles()).map((t) => ({ tag: t.tag }));
  return tags.length ? tags : [{ tag: 'tips' }];
}

export async function generateMetadata({ params }: PageProps<'/articles/tag/[tag]'>): Promise<Metadata> {
  const tag = tagOf((await params).tag);
  if (!tag) return { title: 'Page not found', robots: { index: false } };
  const label = tagLabel(tag);
  return pageMetadata({
    path: `/articles/tag/${tag}`,
    title: `Tambola articles: ${label}`,
    description: `Our Tambola (Housie) articles about ${label.toLowerCase()}: practical, tested ideas for family games, kitty parties and festival nights, newest first.`,
  });
}

/** `/articles/tag/TAG` — every article with that tag, newest first. */
export default async function ArticlesByTag({ params }: PageProps<'/articles/tag/[tag]'>) {
  const tag = tagOf((await params).tag);
  if (!tag) notFound();
  return <ArticleList all={getArticles()} items={articlesWithTag(tag)} tag={tag} />;
}
