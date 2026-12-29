import type { Metadata } from 'next';
import { pageMetadata } from '@/features/website/guide/meta';
import { SITE_NAME } from '@/lib/site';
import { AUTHOR, lastModified, tagLabel } from './article';
import type { Article } from './article';

/** An article's metadata: the guides' canonical + share card, as an Open Graph "article" with its dates and tags. */
export function articleMetadata(a: Article): Metadata {
  const base = pageMetadata({ path: `/articles/${a.slug}`, title: a.title, description: a.description });
  return {
    ...base,
    authors: [{ name: AUTHOR, url: '/about' }],
    openGraph: {
      ...base.openGraph,
      type: 'article',
      siteName: SITE_NAME,
      publishedTime: `${a.date}T09:00:00+05:30`,
      modifiedTime: `${lastModified(a)}T09:00:00+05:30`,
      authors: [AUTHOR],
      tags: a.tags.map(tagLabel),
    },
  };
}
