import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/seo';

// Tells search engines which pages are public. Signed-in areas and payment steps are left out.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin', '/candidate', '/employer', '/api/', '/pay/', '/auth/',
        '/forgot-password', '/reset-password',
        '/assessments/take/', '/assessments/order/', '/assessments/result/', '/assessments/report', '/assessments/pay/',
        '/workshops/ticket/', '/workshops/learn/', '/workshops/pay/',
      ],
    }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
