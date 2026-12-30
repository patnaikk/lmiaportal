import { supabaseAdmin } from '@/lib/supabase'

/**
 * What the recent ESDC syncs changed, read from violator_status_history.
 * That table has no public policy, so this is server-only (service key).
 */

export interface ChangedEmployer {
  name: string
  address: string | null
  province: string | null
  ineligible: boolean
}

export interface RecentChanges {
  /** When the latest update that added or newly barred someone was observed. */
  latestAt: string | null
  /** Added to the list in that update. */
  added: ChangedEmployer[]
  /** Already listed, and became ineligible in that update. */
  becameIneligible: ChangedEmployer[]
  /** Distinct employers that became ineligible in the last 7 days. */
  newlyIneligibleThisWeek: number
}

interface HistoryRow {
  violator_id: number | null
  business_operating_name: string
  event: 'first_seen' | 'changed'
  observed_at: string
  compliance_status: string | null
  prev_compliance_status: string | null
  violators: { address: string | null; province: string | null; removed_from_source: boolean | null } | null
}

const EMPTY: RecentChanges = { latestAt: null, added: [], becameIneligible: [], newlyIneligibleThisWeek: 0 }
const DAY = 24 * 60 * 60 * 1000
const PAGE = 1000

const isIneligible = (status: string | null) => !!status && status.startsWith('INELIGIBLE')

export async function getRecentChanges(): Promise<RecentChanges> {
  const since = new Date(Date.now() - 7 * DAY).toISOString()
  const rows: HistoryRow[] = []

  // PostgREST caps responses at 1000 rows, so page through.
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabaseAdmin
      .from('violator_status_history')
      .select('violator_id, business_operating_name, event, observed_at, compliance_status, prev_compliance_status, violators(address, province, removed_from_source)')
      .in('event', ['first_seen', 'changed'])
      .gte('observed_at', since)
      .order('id', { ascending: false })
      .range(from, from + PAGE - 1)

    if (error) {
      console.error('getRecentChanges:', error.message)
      return EMPTY
    }
    rows.push(...((data ?? []) as unknown as HistoryRow[]))
    if (!data || data.length < PAGE) break
  }

  // Keep only additions and eligible → ineligible moves, and drop records ESDC has since withdrawn.
  const relevant = rows.filter(
    (r) =>
      !r.violators?.removed_from_source &&
      (r.event === 'first_seen' ||
        (isIneligible(r.compliance_status) && !isIneligible(r.prev_compliance_status)))
  )
  if (relevant.length === 0) return EMPTY

  const latestAt = relevant.reduce((max, r) => (r.observed_at > max ? r.observed_at : max), relevant[0].observed_at)
  // One sync writes its events in chunks a few seconds apart.
  const latest = relevant.filter((r) => Date.parse(latestAt) - Date.parse(r.observed_at) < 10 * 60 * 1000)

  const toEmployer = (r: HistoryRow): ChangedEmployer => ({
    name: r.business_operating_name,
    address: r.violators?.address ?? null,
    province: r.violators?.province ?? null,
    ineligible: isIneligible(r.compliance_status),
  })

  return {
    latestAt,
    added: latest.filter((r) => r.event === 'first_seen').map(toEmployer)
      .sort((a, b) => Number(b.ineligible) - Number(a.ineligible) || a.name.localeCompare(b.name)),
    becameIneligible: latest.filter((r) => r.event === 'changed').map(toEmployer)
      .sort((a, b) => a.name.localeCompare(b.name)),
    newlyIneligibleThisWeek: new Set(
      relevant.filter((r) => isIneligible(r.compliance_status)).map((r) => r.violator_id ?? r.business_operating_name)
    ).size,
  }
}

export function formatUpdateDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', timeZone: 'America/Toronto' })
}

export function describeChanges({ added, becameIneligible }: RecentChanges): { title: string; detail: string | null } {
  const employers = (n: number) => `${n} ${n === 1 ? 'employer' : 'employers'}`
  const moved = becameIneligible.length

  if (added.length === 0) return { title: `${employers(moved)} became ineligible to hire`, detail: null }

  const barred = added.filter((e) => e.ineligible).length
  const parts = [
    barred === 0
      ? 'None of them are ineligible to hire'
      : added.length === 1
        ? 'They are ineligible to hire'
        : `${barred} of them ${barred === 1 ? 'is' : 'are'} ineligible to hire`,
  ]
  if (moved > 0) parts.push(`${moved} already listed became ineligible`)

  return { title: `${employers(added.length)} added to the non-compliant list`, detail: parts.join(' · ') }
}
