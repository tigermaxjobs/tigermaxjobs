import type { MetadataRoute } from 'next';
import { SITE, PLACES, JOB_FIELDS_SEO, publicClient, today } from '@/lib/seo';
import { ROUTES } from '@/lib/abroad';

export const dynamic = 'force-dynamic';

// Built on request from the live jobs, so new adverts appear and closed or expired ones drop out by themselves.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const fixed: MetadataRoute.Sitemap = [
    { url: `${SITE}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE}/jobs`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE}/abroad`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE}/assessments`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE}/workshops`, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${SITE}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
    ...PLACES.map(p => ({ url: `${SITE}/jobs/in/${p.slug}`, lastModified: now, changeFrequency: 'daily' as const, priority: 0.8 })),
    ...JOB_FIELDS_SEO.map(f => ({ url: `${SITE}/jobs/field/${f.slug}`, lastModified: now, changeFrequency: 'daily' as const, priority: 0.7 })),
    ...ROUTES.filter(r => r.status !== 'closed').map(r => ({ url: `${SITE}/abroad/${r.slug}`, changeFrequency: 'monthly' as const, priority: 0.6 })),
  ];

  let jobs: MetadataRoute.Sitemap = [];
  try {
    const { data } = await publicClient().from('jobs').select('id,created_at,closes')
      .eq('status', 'live').or(`closes.is.null,closes.gte.${today()}`)
      .order('created_at', { ascending: false }).limit(5000);
    jobs = (data || []).map(j => ({ url: `${SITE}/jobs/${j.id}`, lastModified: j.created_at ? new Date(j.created_at) : now, changeFrequency: 'weekly' as const, priority: 0.7 }));
  } catch { /* database unreachable: still serve the fixed pages */ }

  return [...fixed, ...jobs];
}
