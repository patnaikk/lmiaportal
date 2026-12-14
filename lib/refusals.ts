import { supabase } from './supabase'
import { normalizeEmployerName } from './normalize'
import type { VerifyResult } from './types'

export interface RefusalRow {
  quarter: string
  province: string
  program_stream: string
  occupation_title: string
  noc_code: string
  refused_lmias: number
  refused_positions: number
}

export interface RefusalHistory {
  rows: RefusalRow[]
  totalRefusedLmias: number
  totalRefusedPositions: number
  /** Approved LMIAs for the same name over the same quarters, so refusals have context. */
  approvedLmias: number
}

/**
 * Refused-LMIA history for an employer, from ESDC's Negative LMIA Employers List.
 *
 * A refusal is not a finding of wrongdoing, so this is informational only and
 * must never feed the traffic-light score. Matching is deliberately strict:
 * the normalized name must be EXACTLY equal (to the searched name or to a name
 * ESDC already matched on the approved list). A near-match is not shown, because
 * attaching another business's refusals to this one would be a false statement.
 */
export async function getRefusalHistory(
  searchedName: string,
  result: Pick<VerifyResult, 'positiveMatches' | 'violatorMatches'>,
): Promise<RefusalHistory | null> {
  const names = new Set<string>()
  const searched = normalizeEmployerName(searchedName)
  if (searched) names.add(searched)
  for (const m of result.positiveMatches) {
    if (m.employer_normalized) names.add(m.employer_normalized)
  }
  if (names.size === 0) return null

  try {
    const { data, error } = await supabase
      .from('negative_lmia')
      .select('quarter, province, program_stream, occupation_title, noc_code, refused_lmias, refused_positions, employer_normalized')
      .in('employer_normalized', Array.from(names))
      .order('quarter', { ascending: false })
      .limit(100)
    if (error || !data || data.length === 0) return null

    // If the approved list pinned the employer to a province, ignore same-name
    // refusals from elsewhere (a different business with the same name).
    const provinces = new Set(result.positiveMatches.map((m) => m.province).filter(Boolean))
    const rows = (data as (RefusalRow & { employer_normalized: string })[]).filter(
      (r) => provinces.size === 0 || provinces.has(r.province),
    )
    if (rows.length === 0) return null

    const quarters = new Set(rows.map((r) => r.quarter))
    const approvedLmias = result.positiveMatches
      .filter((m) => quarters.has(m.quarter))
      .reduce((n, m) => n + (m.approved_lmias || 0), 0)

    return {
      rows,
      totalRefusedLmias: rows.reduce((n, r) => n + (r.refused_lmias || 0), 0),
      totalRefusedPositions: rows.reduce((n, r) => n + (r.refused_positions || 0), 0),
      approvedLmias,
    }
  } catch {
    // Table not migrated yet, or transient DB error: show nothing rather than fail the page.
    return null
  }
}
