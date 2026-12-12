// Applies the two 2026 TFWP rules that live in lib/policy-changes.ts to a single
// job offer on /check:
//   1. the 30-city "refusal to process" list for LOW-wage LMIAs, and
//   2. the provincial high-wage / low-wage line (120% of the provincial median).
//
// Pure functions, no I/O. `today` is injected so the date-awareness is testable.
//
// Design rules (see CLAUDE.md + feedback_red_only_same_name):
//  - Never assert an offer is fake. A restricted city is a YELLOW "this needs
//    explaining" flag, because the offer may rest on an LMIA submitted before the
//    restriction began, or the job may be in an exempt sector.
//  - If we cannot tell which stream the offer is in (no wage or province), we show
//    an informational note, not a flag. A high-wage offer must never be penalised.
//  - After the list's valid-until date we stop flagging and say the list needs a
//    re-check, so stale data can never produce a confident wrong answer.

import {
  RESTRICTED_CMAS_TO_2027_01_07,
  RESTRICTED_CMAS_VALID_UNTIL,
  RESTRICTED_CMAS_NEXT_UPDATE,
  WAGE_THRESHOLDS_2026_07_17,
  formatPolicyDate,
} from '@/lib/policy-changes'

export interface PolicyFlag {
  severity: 'red' | 'yellow'
  title: string
  detail: string
  action: string
  actionUrl?: string
}

/** Informational only. Never counted towards the traffic-light score. */
export interface PolicyNote {
  title: string
  detail: string
  href?: string
  hrefLabel?: string
}

export interface PolicyAssessment {
  flags: PolicyFlag[]
  notes: PolicyNote[]
}

export interface PolicyInput {
  /** Two-letter province code from the form (AB, ON, ...). */
  province?: string
  /** Free-text city or town where the job is located. */
  city?: string
  /** Offered wage converted to dollars per hour (NaN/undefined if not given). */
  hourlyWage?: number
  jobTitle?: string
  /** LMIA duration in months, if the user entered it. */
  lmiaMonths?: number | null
  /** Defaults to now. Injected for tests. */
  today?: Date
}

const ESDC_REFUSAL_URL =
  'https://www.canada.ca/en/employment-social-development/services/foreign-workers/refusal.html'
const ESDC_MEDIAN_WAGE_URL =
  'https://www.canada.ca/en/employment-social-development/services/foreign-workers/median-wage.html'

const PROVINCE_NAME_TO_CODE: Record<string, string> = {
  Alberta: 'AB',
  'British Columbia': 'BC',
  Manitoba: 'MB',
  'New Brunswick': 'NB',
  'Newfoundland and Labrador': 'NL',
  'Northwest Territories': 'NT',
  'Nova Scotia': 'NS',
  Nunavut: 'NU',
  Ontario: 'ON',
  'Prince Edward Island': 'PE',
  Quebec: 'QC',
  Saskatchewan: 'SK',
  Yukon: 'YT',
}

// ── City → restricted CMA ──────────────────────────────────────────────────
// Only municipalities we are confident sit inside the named census metropolitan
// area. Keys are normalised (lower-case, no accents, no punctuation). A city that
// is not here simply gets no city flag, so errors of omission are safe.

type Cma = (typeof RESTRICTED_CMAS_TO_2027_01_07)[number]

const CMA_MEMBERS: Record<Cma, string[]> = {
  "St. John's, NL": ["st john's", 'st johns', 'saint johns', 'mount pearl', 'paradise'],
  'Halifax, NS': ['halifax', 'dartmouth', 'bedford', 'sackville'],
  'Moncton, NB': ['moncton', 'dieppe', 'riverview'],
  'Fredericton, NB': ['fredericton'],
  'Montréal, QC': ['montreal', 'laval', 'longueuil', 'brossard', 'terrebonne', 'repentigny', 'saint jerome', 'blainville', 'boucherville'],
  'Ottawa-Gatineau, ON/QC': ['ottawa', 'gatineau', 'kanata', 'nepean', 'orleans', 'barrhaven', 'stittsville', 'aylmer', 'hull'],
  'Kingston, ON': ['kingston'],
  'Belleville–Quinte West, ON': ['belleville', 'quinte west', 'trenton'],
  'Peterborough, ON': ['peterborough'],
  'Oshawa, ON': ['oshawa', 'whitby', 'clarington', 'bowmanville', 'courtice'],
  'Toronto, ON': [
    'toronto', 'mississauga', 'brampton', 'markham', 'vaughan', 'richmond hill', 'oakville',
    'milton', 'pickering', 'ajax', 'aurora', 'newmarket', 'caledon', 'etobicoke', 'scarborough',
    'north york', 'woodbridge', 'thornhill', 'king city', 'georgina', 'halton hills', 'georgetown',
  ],
  'Hamilton, ON': ['hamilton', 'burlington', 'stoney creek', 'ancaster', 'dundas', 'grimsby'],
  'St. Catharines-Niagara, ON': ['st catharines', 'saint catharines', 'niagara falls', 'welland', 'thorold', 'niagara on the lake', 'fort erie', 'port colborne'],
  'Kitchener-Cambridge-Waterloo, ON': ['kitchener', 'waterloo', 'cambridge'],
  'Brantford, ON': ['brantford'],
  'Guelph, ON': ['guelph'],
  'London, ON': ['london'],
  'Windsor, ON': ['windsor', 'lasalle', 'tecumseh', 'amherstburg'],
  'Barrie, ON': ['barrie', 'innisfil'],
  'Greater Sudbury, ON': ['sudbury', 'greater sudbury'],
  'Regina, SK': ['regina'],
  'Saskatoon, SK': ['saskatoon'],
  'Lethbridge, AB': ['lethbridge'],
  'Calgary, AB': ['calgary', 'airdrie', 'cochrane', 'chestermere'],
  'Red Deer, AB': ['red deer'],
  'Edmonton, AB': ['edmonton', 'st albert', 'saint albert', 'sherwood park', 'leduc', 'spruce grove', 'fort saskatchewan', 'stony plain', 'beaumont'],
  'Kelowna, BC': ['kelowna', 'west kelowna', 'lake country', 'peachland'],
  'Abbotsford-Mission, BC': ['abbotsford', 'mission'],
  'Vancouver, BC': [
    'vancouver', 'burnaby', 'surrey', 'richmond', 'coquitlam', 'langley', 'delta', 'north vancouver',
    'west vancouver', 'new westminster', 'port coquitlam', 'port moody', 'maple ridge', 'pitt meadows',
    'white rock', 'tsawwassen',
  ],
  'Nanaimo, BC': ['nanaimo', 'lantzville'],
}

function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[.,]/g, ' ')
    .replace(/[-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const CITY_TO_CMA: Map<string, Cma> = (() => {
  const m = new Map<string, Cma>()
  for (const [cma, members] of Object.entries(CMA_MEMBERS) as [Cma, string[]][]) {
    for (const member of members) m.set(norm(member), cma)
  }
  return m
})()

/**
 * Match free text like "Toronto", "Brampton, ON" or "Surrey BC" to one of the
 * restricted CMAs. Tolerates a trailing province code. Returns null when unsure.
 */
export function matchRestrictedCma(city: string | undefined): Cma | null {
  if (!city) return null
  let n = norm(city)
  // Drop a trailing province code or name ("surrey bc", "brampton ontario").
  n = n.replace(/\s+(ab|bc|mb|nb|nl|ns|nt|nu|on|pe|qc|sk|yt)$/, '')
  for (const name of Object.keys(PROVINCE_NAME_TO_CODE)) {
    const suffix = ' ' + norm(name)
    if (n.endsWith(suffix)) n = n.slice(0, -suffix.length)
  }
  return CITY_TO_CMA.get(n) ?? null
}

function cmaProvince(cma: Cma): string | undefined {
  const code = cma.split(', ').pop()
  return code && code.length === 2 ? code : undefined // 'ON/QC' (Ottawa-Gatineau) is ambiguous
}

export function highWageThreshold(provinceCode: string | undefined): { province: string; threshold: number } | null {
  if (!provinceCode) return null
  const entry = WAGE_THRESHOLDS_2026_07_17.find((t) => PROVINCE_NAME_TO_CODE[t.province] === provinceCode)
  return entry ? { province: entry.province, threshold: entry.current } : null
}

// Job titles that suggest a sector exempt from the city restriction. This is a
// hint only (the real test is the employer's sector), so it softens wording
// rather than clearing the offer.
const EXEMPT_TITLE_HINTS = [
  'farm', 'agricultur', 'harvest', 'greenhouse', 'orchard', 'livestock', 'dairy', 'crop', 'picker',
  'construction', 'carpenter', 'framer', 'labourer', 'roofer', 'concrete', 'drywall',
  'nurse', 'nursing', 'personal support', 'health care aide', 'healthcare aide', 'care aide', 'hospital',
  'caregiver', 'home child care', 'home support',
  'early childhood', 'ece',
  'meat', 'slaughter', 'food process', 'food manufactur', 'packing plant',
]

function looksExempt(jobTitle: string | undefined): boolean {
  if (!jobTitle) return false
  const t = jobTitle.toLowerCase()
  return EXEMPT_TITLE_HINTS.some((h) => t.includes(h))
}

function money(n: number): string {
  return `$${n.toFixed(2)}`
}

export function assessOfferPolicy(input: PolicyInput): PolicyAssessment {
  const today = input.today ?? new Date()
  const todayIso = today.toISOString().slice(0, 10)
  const flags: PolicyFlag[] = []
  const notes: PolicyNote[] = []

  const cma = matchRestrictedCma(input.city)
  const provinceCode = input.province || (cma ? cmaProvince(cma) : undefined)
  const threshold = highWageThreshold(provinceCode)
  const wage = input.hourlyWage !== undefined && !isNaN(input.hourlyWage) && input.hourlyWage > 0 ? input.hourlyWage : undefined

  const stream: 'low' | 'high' | 'unknown' =
    wage !== undefined && threshold ? (wage < threshold.threshold ? 'low' : 'high') : 'unknown'

  // Wage vs the provincial high-wage line (informational).
  if (stream !== 'unknown' && wage !== undefined && threshold) {
    notes.push({
      title: stream === 'low' ? 'This offer falls in the low-wage stream' : 'This offer is above the high-wage line',
      detail:
        stream === 'low'
          ? `${money(wage)}/hr is below ${money(threshold.threshold)}/hr, the line between low-wage and high-wage in ${threshold.province} since July 17, 2026. Low-wage LMIAs carry more restrictions: a cap on how many such workers an employer can have, a longer advertising period, and the city restriction below.`
          : `${money(wage)}/hr is at or above ${money(threshold.threshold)}/hr, the high-wage line in ${threshold.province} since July 17, 2026, so the low-wage city restriction does not apply to this offer. That line is 120% of the provincial median wage and ESDC resets it periodically.`,
      href: ESDC_MEDIAN_WAGE_URL,
      hrefLabel: 'ESDC median wage page',
    })
  }

  // Low-wage LMIA length: up to 2 years, only for applications on/after Nov 6 2026.
  if (stream === 'low' && input.lmiaMonths && input.lmiaMonths > 24) {
    flags.push({
      severity: 'yellow',
      title: `A ${input.lmiaMonths}-month LMIA is longer than a low-wage LMIA can be`,
      detail:
        'Since November 6, 2026 a low-wage LMIA can cover up to two years (24 months). Before that date the limit was one year. A low-wage LMIA stated as longer than 24 months does not match the program rules.',
      action: 'Ask the employer for the LMIA number and check the duration on the document itself.',
      actionUrl: 'https://www.canada.ca/en/employment-social-development/services/foreign-workers/median-wage/low/requirements.html',
    })
  }

  // City restriction.
  if (input.city && input.city.trim()) {
    if (!cma) {
      notes.push({
        title: `We couldn't match "${input.city.trim()}" to a restricted area`,
        detail:
          "That doesn't mean it's unrestricted. The restriction applies to whole metro areas (for example Brampton and Mississauga are part of Toronto's). Check the full list.",
        href: '/rule-changes',
        hrefLabel: 'See the full list of 30 cities',
      })
    } else if (todayIso > RESTRICTED_CMAS_VALID_UNTIL) {
      notes.push({
        title: 'The city restriction list has expired',
        detail: `The list we hold covered applications up to ${formatPolicyDate(RESTRICTED_CMAS_VALID_UNTIL)}. ESDC publishes a new list each quarter, so ${cma} may or may not still be restricted. Check ESDC's current page before relying on this check.`,
        href: ESDC_REFUSAL_URL,
        hrefLabel: 'ESDC refusal-to-process page',
      })
    } else if (stream === 'high') {
      // Already covered by the wage note above: the restriction is for low-wage only.
    } else if (stream === 'low') {
      const exempt = looksExempt(input.jobTitle)
      flags.push({
        severity: 'yellow',
        title: `ESDC is not processing new low-wage LMIAs in ${cma.replace(/, [A-Z/]+$/, '')} right now`,
        detail:
          `ESDC is refusing to process low-wage LMIA applications in the ${cma} area until ${formatPolicyDate(RESTRICTED_CMAS_VALID_UNTIL)}, because unemployment there is 6% or higher. ` +
          `At ${money(wage as number)}/hr this offer is low-wage. ` +
          (exempt
            ? 'Some jobs are exempt (farm work, construction, food manufacturing, hospitals, nursing and residential care, some caregiver roles, early childhood educators), and this job title may fall into one of those. '
            : 'Only a few sectors are exempt (farm work, construction, food manufacturing, hospitals, nursing and residential care, some caregiver roles, early childhood educators). ') +
          'An application submitted before the restriction began can still be processed, so this does not prove the offer is fake. It does mean it needs a clear explanation.',
        action:
          'Ask the employer when the LMIA application was submitted and for the LMIA number. Then confirm the job is in an exempt sector or the application predates the restriction. Do not pay anyone until you have verified it.',
        actionUrl: ESDC_REFUSAL_URL,
      })
    } else {
      notes.push({
        title: `${cma.replace(/, [A-Z/]+$/, '')} is on ESDC's low-wage refusal list`,
        detail: `Until ${formatPolicyDate(RESTRICTED_CMAS_VALID_UNTIL)}, ESDC will not process new low-wage LMIAs in this area (next list ${formatPolicyDate(RESTRICTED_CMAS_NEXT_UPDATE)}). Add the offered wage and province to see whether this offer is low-wage. High-wage offers are not affected.`,
        href: ESDC_REFUSAL_URL,
        hrefLabel: 'ESDC refusal-to-process page',
      })
    }
  }

  return { flags, notes }
}
