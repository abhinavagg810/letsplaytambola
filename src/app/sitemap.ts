import type { MetadataRoute } from 'next';
import { lastModified, usedTags } from '@/features/articles/article';
import { getArticles } from '@/features/articles/load';
import { SITE_URL } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const articles = getArticles();
  const newest = articles.length ? lastModified(articles[0]) : undefined;
  return [
    { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/host`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/join`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/how-to-play`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/ways-to-win`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/tambola-number-calls`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/tambola-ticket-generator`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/tambola-number-caller`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/articles`, changeFrequency: 'daily', priority: 0.7, ...(newest ? { lastModified: newest } : {}) },
    ...usedTags(articles).map(({ tag }) => {
      const latest = articles.find((a) => a.tags.includes(tag));
      return { url: `${SITE_URL}/articles/tag/${tag}`, changeFrequency: 'weekly' as const, priority: 0.4, ...(latest ? { lastModified: lastModified(latest) } : {}) };
    }),
    ...articles.map((a) => ({ url: `${SITE_URL}/articles/${a.slug}`, changeFrequency: 'monthly' as const, priority: 0.6, lastModified: lastModified(a) })),
    { url: `${SITE_URL}/about`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/contact`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE_URL}/terms`, changeFrequency: 'yearly', priority: 0.2 },
  ];
}
