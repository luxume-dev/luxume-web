import { supabase } from '@/lib/supabase';
import { SITE_URL } from '@/lib/site';
// TEMP (review): location module is noindex (src/app/locations/layout.js), so it is left out of the sitemap.
// import { getLocations } from '@/services/supabase';

// Revalidate the sitemap hourly so newly published brands/blogs/jobs get picked
// up without a redeploy.
export const revalidate = 10;

const STATIC_ROUTES = [
  { path: '', changeFrequency: 'weekly', priority: 1.0 },
  { path: '/about', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/products', changeFrequency: 'weekly', priority: 0.9 },
  // { path: '/locations', changeFrequency: 'monthly', priority: 0.7 }, // TEMP (review): noindex
  { path: '/projects', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/blog', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/guarantee', changeFrequency: 'yearly', priority: 0.7 },
  { path: '/dos-and-donts', changeFrequency: 'yearly', priority: 0.6 },
  { path: '/careers', changeFrequency: 'weekly', priority: 0.5 },
  { path: '/contact', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/terms-conditions', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/privacy-policy', changeFrequency: 'yearly', priority: 0.2 },
];

/**
 * Fetch dynamic routes from Supabase. Each source is resolved independently so
 * one failing table degrades that section only — the sitemap still ships with
 * every static route plus whatever else resolved.
 */
async function getDynamicEntries() {
  const [brands, blogs, careers] = await Promise.allSettled([
    supabase.from('brands').select('slug, created_at').eq('is_draft', false),
    supabase.from('blogs').select('slug, created_at').eq('status', 'published'),
    supabase.from('careers').select('id, created_at').eq('is_active', true),
  ]);

  const rowsOf = (result) =>
    result.status === 'fulfilled' && !result.value.error ? result.value.data ?? [] : [];

  return [
    ...rowsOf(brands)
      .filter((row) => row.slug)
      .map((row) => ({
        url: `${SITE_URL}/products/${row.slug}`,
        lastModified: row.created_at ? new Date(row.created_at) : new Date(),
        changeFrequency: 'monthly',
        priority: 0.8,
      })),
    ...rowsOf(blogs)
      .filter((row) => row.slug)
      .map((row) => ({
        url: `${SITE_URL}/blog/${row.slug}`,
        lastModified: row.created_at ? new Date(row.created_at) : new Date(),
        changeFrequency: 'monthly',
        priority: 0.6,
      })),
    ...rowsOf(careers)
      .filter((row) => row.id)
      .map((row) => ({
        url: `${SITE_URL}/careers/${row.id}`,
        lastModified: row.created_at ? new Date(row.created_at) : new Date(),
        changeFrequency: 'weekly',
        priority: 0.4,
      })),
  ];
}

/** Company pages (/privacy-policy, /terms-conditions) saved as drafts in the dashboard are 404s */
async function getDraftCompanyPaths() {
  const { data, error } = await supabase.from('company_page').select('slug').eq('is_draft', true);
  if (error) return new Set();
  return new Set((data ?? []).map((row) => `/${row.slug}`));
}

export default async function sitemap() {
  const now = new Date();
  const draftPaths = await getDraftCompanyPaths();

  const staticEntries = STATIC_ROUTES.filter(({ path }) => !draftPaths.has(path)).map(({ path, changeFrequency, priority }) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  }));

  // TEMP (review): location pages are noindex; restore this block and add ...locationEntries back below.
  // Locations come from the dashboard (table `locations`)
  // const locationEntries = [
  //   ...(await getLocations()).map((l) => `/${l.slug}`),
  // ].map((path) => ({ url: `${SITE_URL}${path}`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 }));

  return [...staticEntries, ...(await getDynamicEntries())];
}
