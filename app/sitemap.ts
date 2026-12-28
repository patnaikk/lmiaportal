import { MetadataRoute } from 'next'
import { createClient } from '@supabase/supabase-js'
import { normalizeEmployerName } from '@/lib/normalize'
import { fromSlug, toSlug } from '@/lib/slug'

const BASE = 'https://lmiacheck.ca'

export const revalidate = 86400 // rebuild once per day

const staticRoutes = [
  { path: '/', priority: 1.0, changeFreq: 'weekly' },
  { path: '/check', priority: 0.9, changeFreq: 'weekly' },
  { path: '/results', priority: 0.8, changeFreq: 'daily' },
  { path: '/faq', priority: 0.8, changeFreq: 'monthly' },
  { path: '/bulk', priority: 0.7, changeFreq: 'monthly' },
  { path: '/banned', priority: 0.8, changeFreq: 'weekly' },
  { path: '/reports', priority: 0.7, changeFreq: 'monthly' },
  { path: '/rule-changes', priority: 0.8, changeFreq: 'weekly' },
  { path: '/updates', priority: 0.7, changeFreq: 'weekly' },
  { path: '/guide', priority: 0.6, changeFreq: 'monthly' },
  { path: '/reference', priority: 0.6, changeFreq: 'monthly' },
  { path: '/help/i-paid', priority: 0.6, changeFreq: 'monthly' },
  { path: '/about', priority: 0.5, changeFreq: 'monthly' },
  { path: '/contact', priority: 0.4, changeFreq: 'yearly' },
  { path: '/questions', priority: 0.8, changeFreq: 'monthly' },
  { path: '/spot-lmia-fraud', priority: 0.7, changeFreq: 'monthly' },
  { path: '/verify-lmia', priority: 0.7, changeFreq: 'monthly' },
  { path: '/recruiter-blacklist', priority: 0.7, changeFreq: 'weekly' },
  { path: '/owp-vw', priority: 0.6, changeFreq: 'monthly' },
]

// Its own client: lib/supabase turns Next's fetch cache off, and the sitemap
// should be built once a day, not on every crawler request.
const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!)

const PAGE = 1000 // PostgREST's silent row cap
const PARALLEL = 8

type Page<T> = PromiseLike<{ data: T[] | null; error: unknown }>

// Every row of a query. Errors are thrown: a sitemap that fails is retried by
// search engines, one that silently lists nothing is believed.
async function fetchAll<T>(query: (from: number, to: number) => Page<T>): Promise<T[]> {
  const rows: T[] = []
  for (let start = 0; ; start += PARALLEL * PAGE) {
    const pages = await Promise.all(
      Array.from({ length: PARALLEL }, (_, i) => query(start + i * PAGE, start + (i + 1) * PAGE - 1))
    )
    for (const { data, error } of pages) {
      if (error) throw error
      rows.push(...(data ?? []))
    }
    if ((pages[pages.length - 1].data?.length ?? 0) < PAGE) return rows
  }
}

type EmployerRow = { name: string | null; ingested_at: string | null }

async function getEmployerSlugs(): Promise<{ slug: string; lastMod: Date }[]> {
  const [violators, positive] = await Promise.all([
    // Banned employers. Records ESDC has withdrawn are left out.
    fetchAll<EmployerRow>((from, to) =>
      db
        .from('violators')
        .select('name:business_operating_name, ingested_at')
        .is('removed_from_source', null)
        .order('id')
        .range(from, to)
    ),
    // Approved LMIA employers
    fetchAll<EmployerRow>((from, to) =>
      db.from('positive_lmia').select('name:employer_name, ingested_at').order('id').range(from, to)
    ),
  ])

  const results = new Map<string, Date>()
  for (const { name, ingested_at } of [...violators, ...positive]) {
    if (!name) continue
    const slug = toSlug(name)
    // The employer page searches for the words in its address. Skip the few
    // names that don't survive that trip, or the page would look up someone else.
    if (!slug || normalizeEmployerName(fromSlug(slug)) !== normalizeEmployerName(name)) continue
    if (!results.has(slug)) results.set(slug, new Date(ingested_at ?? Date.now()))
  }

  return Array.from(results, ([slug, lastMod]) => ({ slug, lastMod }))
}

async function getReportMonths(): Promise<string[]> {
  const data = await fetchAll<{ decision_date: string }>((from, to) =>
    db
      .from('violators')
      .select('decision_date')
      .not('decision_date', 'is', null)
      .order('decision_date', { ascending: false })
      .order('id')
      .range(from, to)
  )
  const months = new Set(data.map((row) => row.decision_date.slice(0, 7))) // YYYY-MM
  return Array.from(months).slice(0, 36) // max 3 years back
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  const [employerSlugs, reportMonths] = await Promise.all([
    getEmployerSlugs(),
    getReportMonths(),
  ])

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map(({ path, priority, changeFreq }) => ({
    url: `${BASE}${path}`,
    lastModified: now,
    changeFrequency: changeFreq as MetadataRoute.Sitemap[number]['changeFrequency'],
    priority,
  }))

  const employerEntries: MetadataRoute.Sitemap = employerSlugs.map(({ slug, lastMod }) => ({
    url: `${BASE}/employer/${slug}`,
    lastModified: lastMod,
    changeFrequency: 'weekly' as const,
    priority: 0.75,
  }))

  const reportEntries: MetadataRoute.Sitemap = reportMonths.map((month) => ({
    url: `${BASE}/reports/${month}`,
    lastModified: now,
    changeFrequency: 'monthly' as const,
    priority: 0.65,
  }))

  return [...staticEntries, ...employerEntries, ...reportEntries]
}
