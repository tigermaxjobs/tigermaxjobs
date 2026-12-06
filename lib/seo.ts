// Search engine helpers: site address, page metadata, Google job data and the job landing pages.
import { createClient } from '@supabase/supabase-js';

export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.tigermaxjobs.com').replace(/\/+$/, '');
export const SITE_NAME = 'Tigermax Jobs';
export const OG_IMAGE = { url: '/og.png', width: 1200, height: 630, alt: 'Tigermax Jobs: jobs in Zimbabwe, online and abroad' };
export const JOBS_PER_PAGE = 25;

/** Metadata for a public page: canonical address plus the preview shown on WhatsApp, Facebook, X and LinkedIn. */
export function pageMeta(o: { title: string; description: string; path: string; index?: boolean }) {
  const description = clip(o.description, 300);
  return {
    title: o.title,
    description,
    alternates: { canonical: o.path },
    robots: o.index === false ? { index: false, follow: true } : undefined,
    openGraph: { title: o.title, description, url: o.path, siteName: SITE_NAME, type: 'website' as const, locale: 'en_ZW', images: [OG_IMAGE] },
    twitter: { card: 'summary_large_image' as const, title: o.title, description, images: [OG_IMAGE.url] },
  };
}

export function clip(s: string | null | undefined, n: number) {
  const t = (s || '').replace(/\s+/g, ' ').trim();
  return t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…';
}

/** Public, signed-out database client for the sitemap. Sees only what any visitor can see. */
export function publicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
}

export function today() { return new Date().toISOString().slice(0, 10); }

type Job = {
  id: string; title: string; employer_name: string; location?: string | null; work_mode: string; country?: string | null;
  category?: string | null; summary?: string | null; requirements?: string[] | null; documents?: string[] | null;
  pay?: string | null; closes?: string | null; created_at?: string | null; status?: string | null;
};

const vague = (s?: string | null) => !s || /^not stated/i.test(s.trim());

export function jobPlace(j: Job) {
  if (j.work_mode === 'remote') return 'Online / remote';
  const parts = [vague(j.location) ? null : j.location, vague(j.country) ? null : j.country].filter(Boolean) as string[];
  if (parts.length === 2 && parts[0]!.toLowerCase().includes(parts[1]!.toLowerCase())) parts.pop();
  return parts.join(', ') || 'Zimbabwe';
}

export function jobIsOpen(j: Job) { return j.status === 'live' && (!j.closes || j.closes >= today()); }

export function jobMeta(j: Job) {
  const title = clip(`${j.title} at ${j.employer_name}, ${jobPlace(j)}`, 90) + ' | Tigermax Jobs';
  const bits = [clip(j.summary, 170), j.closes ? `Closes ${j.closes}.` : '', 'Apply with one CV on Tigermax Jobs.'].filter(Boolean);
  return pageMeta({ title, description: bits.join(' '), path: `/jobs/${j.id}`, index: jobIsOpen(j) });
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const list = (h: string, items?: string[] | null) => items?.length ? `<p><strong>${h}</strong></p><ul>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : '';

/**
 * Google for Jobs data for one advert. Returned only for open Zimbabwe and online adverts.
 * Abroad adverts are left out on purpose: Google does not accept job data for listings tied to a fee paid by the job seeker.
 */
export function jobPostingLd(j: Job) {
  if (!jobIsOpen(j) || j.work_mode === 'offshore' || !j.summary) return null;
  const ld: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: j.title,
    description: `<p>${esc(j.summary)}</p>${list('Requirements', j.requirements)}${list('Documents', j.documents)}`,
    datePosted: (j.created_at || new Date().toISOString()).slice(0, 10),
    hiringOrganization: { '@type': 'Organization', name: j.employer_name },
    identifier: { '@type': 'PropertyValue', name: SITE_NAME, value: j.id },
    url: `${SITE}/jobs/${j.id}`,
    directApply: false,
  };
  if (j.closes) ld.validThrough = `${j.closes}T23:59:59+02:00`;
  if (j.category) ld.industry = j.category;
  if (j.work_mode === 'remote') {
    ld.jobLocationType = 'TELECOMMUTE';
    ld.applicantLocationRequirements = { '@type': 'Country', name: 'Zimbabwe' };
  } else {
    const zw = !j.country || /zimbabwe/i.test(j.country);
    ld.jobLocation = { '@type': 'Place', address: {
      '@type': 'PostalAddress',
      ...(vague(j.location) ? {} : { addressLocality: j.location }),
      addressCountry: zw ? 'ZW' : j.country,
    } };
  }
  return ld;
}

export const ORGANIZATION_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'EmploymentAgency',
      '@id': `${SITE}/#organization`,
      name: SITE_NAME,
      legalName: 'Tigermax Jobs (Private) Limited',
      url: SITE,
      logo: `${SITE}/logo.png`,
      image: `${SITE}/og.png`,
      description: 'Recruitment agency and job board in Harare, Zimbabwe: jobs in Zimbabwe, online and abroad.',
      email: 'admin@tigermaxjobs.com',
      telephone: '+263771331008',
      address: { '@type': 'PostalAddress', streetAddress: '4th Floor, 3 Anchor House, 54 Jason Moyo Avenue', addressLocality: 'Harare', addressCountry: 'ZW' },
      areaServed: 'Zimbabwe',
      sameAs: ['https://www.tiktok.com/@tigermaxjobs', 'https://www.facebook.com/tigemaxjobs'],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#website`,
      url: SITE,
      name: SITE_NAME,
      publisher: { '@id': `${SITE}/#organization` },
      potentialAction: { '@type': 'SearchAction', target: `${SITE}/jobs?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
    },
  ],
};

/** JSON for a <script type="application/ld+json"> tag, safe against "</script>" inside advert text. */
export function ldJson(data: unknown) { return JSON.stringify(data).replace(/</g, '\\u003c'); }

// ── Landing pages: /jobs/in/<place> and /jobs/field/<field> ─────────────────────────────

export type Landing = {
  slug: string; name: string; h1: string; title: string; description: string; intro: string;
  /** Applied to the jobs query. Words are matched anywhere in the column, any case. */
  match: { mode?: 'onsite' | 'remote' | 'offshore'; location?: string[]; country?: string[]; words?: string[] };
};

const place = (slug: string, name: string, match: Landing['match'], intro: string, abroad = false): Landing => ({
  slug, name, match, intro,
  h1: abroad ? `Jobs in ${name} for Zimbabweans` : `Jobs in ${name}`,
  title: abroad ? `Jobs in ${name} for Zimbabweans | Tigermax Jobs` : `Jobs in ${name}: latest vacancies | Tigermax Jobs`,
  description: abroad
    ? `Open jobs in ${name} that Zimbabweans can apply for, updated every morning. Tigermax Jobs gives step-by-step application admin support from Harare.`
    : `Latest job vacancies in ${name}, updated every morning. Upload your CV once and Tigermax Jobs matches you to new ${name} jobs.`,
});

export const PLACES: Landing[] = [
  place('zimbabwe', 'Zimbabwe', { mode: 'onsite' }, 'Vacancies across Zimbabwe from employers, councils, universities, NGOs and private companies.'),
  place('harare', 'Harare', { mode: 'onsite', location: ['harare'] }, 'Vacancies in Harare and the surrounding areas.'),
  place('bulawayo', 'Bulawayo', { mode: 'onsite', location: ['bulawayo'] }, 'Vacancies in Bulawayo and Matabeleland.'),
  place('mutare', 'Mutare', { mode: 'onsite', location: ['mutare'] }, 'Vacancies in Mutare and Manicaland.'),
  place('new-zealand', 'New Zealand', { country: ['new zealand'] }, 'New Zealand roles open to applicants from Zimbabwe.', true),
  place('ireland', 'Ireland', { country: ['ireland'] }, 'Roles in Ireland open to applicants from Zimbabwe.', true),
  place('united-arab-emirates', 'the UAE and Dubai', { country: ['united arab emirates', 'uae', 'dubai'] }, 'Roles in Dubai, Abu Dhabi and the wider UAE.', true),
  place('saudi-arabia', 'Saudi Arabia', { country: ['saudi'] }, 'Roles in Saudi Arabia open to applicants from Zimbabwe.', true),
  place('maldives', 'the Maldives', { country: ['maldives'] }, 'Resort and hospitality roles in the Maldives.', true),
  {
    slug: 'remote', name: 'Online / remote', match: { mode: 'remote' },
    h1: 'Online and remote jobs you can do from Zimbabwe',
    title: 'Online and remote jobs for Zimbabweans | Tigermax Jobs',
    description: 'Remote and online jobs you can do from Zimbabwe, updated every morning. Upload your CV once and Tigermax Jobs matches you to new remote roles.',
    intro: 'Work for employers anywhere without leaving Zimbabwe.',
  },
];

const field = (slug: string, name: string, words: string[]): Landing => ({
  slug, name, match: { words },
  h1: `${name} jobs`,
  title: `${name} jobs in Zimbabwe, online and abroad | Tigermax Jobs`,
  description: `Latest ${name.toLowerCase()} jobs in Zimbabwe, online and abroad, updated every morning. Upload your CV once and Tigermax Jobs matches you to new roles.`,
  intro: `Open ${name.toLowerCase()} vacancies in Zimbabwe, online and abroad.`,
});

export const JOB_FIELDS_SEO: Landing[] = [
  field('accounting-finance', 'Accounting and finance', ['account', 'financ', 'audit']),
  field('customer-service', 'Customer service', ['customer']),
  field('teaching-education', 'Teaching and education', ['teach', 'educat', 'lectur']),
  field('hospitality', 'Hospitality', ['hospitality', 'food', 'kitchen', 'hotel', 'cruise']),
  field('healthcare', 'Healthcare and care assistant', ['health', 'nurs', 'care assist', 'medical']),
  field('it', 'IT and computing', ['it support', 'software', 'ict', 'information tech', 'developer']),
  field('administration', 'Administration', ['admin', 'secretar', 'reception']),
  field('sales-marketing', 'Sales and marketing', ['sales', 'marketing']),
  field('engineering-construction', 'Engineering and construction', ['engineer', 'construct', 'technic']),
  field('human-resources', 'Human resources', ['human resource']),
  field('driving-logistics', 'Driving and logistics', ['driv', 'logistic', 'transport']),
  field('attachment-internship', 'Attachment and internship', ['attach', 'intern', 'graduate train']),
];

/** PostgREST "or" filter text for a landing page, or null when only the work mode applies. */
export function landingOr(l: Landing, kind: 'place' | 'field') {
  const safe = (w: string) => w.replace(/[%,()]/g, '');
  if (kind === 'field') return (l.match.words || []).flatMap(w => [`category.ilike.%${safe(w)}%`, `title.ilike.%${safe(w)}%`]).join(',') || null;
  const parts = [...(l.match.location || []).map(w => `location.ilike.%${safe(w)}%`), ...(l.match.country || []).map(w => `country.ilike.%${safe(w)}%`)];
  return parts.join(',') || null;
}
