/**
 * Resolve a Canadian province/territory code from a violator address.
 *
 * `violators.province` is empty on almost every row, so pages fall back to the
 * free-text address ESDC publishes. Those addresses come in many shapes:
 *
 *   "15048 72 Avenue\nSurrey, BC\nV3S 2G2"          code after a comma
 *   "10418 107 Avenue NW\nEdmonton AB\nT5H 0W1"      no comma
 *   "1-104 Rue de pointe\nGatineau, Québec\nJ8T 2E6" full name with an accent
 *   "Apt. 132, 2002 Quebec Avenue\nSaskatoon, SK"    province name in the street
 *   "3066 County Road 20\nInternational Falls, Minnesota\n56649\nUSA"
 *   "No registered address"
 *
 * The province belongs on the city line, so we read lines from the bottom up
 * and only accept a code or name at the END of a line. A name anywhere else
 * ("Quebec Avenue") is never trusted. If no line names a province, the first
 * letter of a Canadian postal code settles it.
 */

export const PROVINCE_NAMES: Record<string, string> = {
  AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick',
  NL: 'Newfoundland and Labrador', NS: 'Nova Scotia', NT: 'Northwest Territories', NU: 'Nunavut',
  ON: 'Ontario', PE: 'Prince Edward Island', QC: 'Quebec', SK: 'Saskatchewan', YT: 'Yukon',
}

const CODES = new Set(Object.keys(PROVINCE_NAMES))

// Lowercased, accent-stripped names and aliases, longest first so
// "newfoundland and labrador" wins over "newfoundland".
const ALIASES: [string, string][] = ([
  ['alberta', 'AB'],
  ['british columbia', 'BC'], ['colombie-britannique', 'BC'], ['b.c', 'BC'],
  ['manitoba', 'MB'],
  ['new brunswick', 'NB'], ['nouveau-brunswick', 'NB'],
  ['newfoundland and labrador', 'NL'], ['newfoundland & labrador', 'NL'], ['newfoundland', 'NL'],
  ['terre-neuve-et-labrador', 'NL'],
  ['nova scotia', 'NS'], ['nouvelle-ecosse', 'NS'],
  ['northwest territories', 'NT'], ['territoires du nord-ouest', 'NT'], ['nwt', 'NT'],
  ['nunavut', 'NU'],
  ['ontario', 'ON'],
  ['prince edward island', 'PE'], ['ile-du-prince-edouard', 'PE'], ['p.e.i', 'PE'], ['pei', 'PE'],
  ['quebec', 'QC'], ['que', 'QC'],
  ['saskatchewan', 'SK'],
  ['yukon', 'YT'], ['yukon territory', 'YT'],
] as [string, string][]).sort((a, b) => b[0].length - a[0].length)

const POSTAL = /\b([A-Z])(\d)([A-Z])\s?\d[A-Z]\d\b/i
const POSTAL_ONLY = /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/i
const OUTSIDE_CANADA = /^(usa|u\.s\.a\.?|united states( of america)?|us)$/i

// First letter of a postal code → province. X is shared by NT and NU.
const POSTAL_LETTER: Record<string, string> = {
  A: 'NL', B: 'NS', C: 'PE', E: 'NB', G: 'QC', H: 'QC', J: 'QC',
  K: 'ON', L: 'ON', M: 'ON', N: 'ON', P: 'ON', R: 'MB', S: 'SK', T: 'AB', V: 'BC', Y: 'YT',
}

function fold(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ /g, ' ').toLowerCase()
}

/** Province named at the end of one address line, or null. */
function provinceAtEndOfLine(rawLine: string): string | null {
  // Drop a trailing postal code and "Canada" so "Toronto, ON M5V 1A1, Canada" still ends in ON.
  let line = rawLine.replace(/[\s,]*canada\.?\s*$/i, '').replace(/[\s,]*[A-Z]\d[A-Z]\s?\d[A-Z]\d\s*$/i, '').trim()
  line = line.replace(/[\s.,;)]+$/, '')

  const code = line.match(/(?:^|[\s,(])([A-Za-z]{2})$/)
  if (code && CODES.has(code[1].toUpperCase())) {
    // Bare lowercase two-letter words ("on", "pe") are English, not codes.
    if (code[1] === code[1].toUpperCase()) return code[1].toUpperCase()
  }

  const f = fold(line)
  for (const [alias, c] of ALIASES) {
    if (f === alias || f.endsWith(` ${alias}`) || f.endsWith(`,${alias}`) || f.endsWith(`(${alias}`)) return c
  }
  return null
}

/**
 * Two-letter province code for an address, or null when it is missing,
 * outside Canada, or cannot be read.
 */
export function extractProvinceFromAddress(address?: string | null): string | null {
  if (!address) return null
  const lines = address.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  if (lines.some((l) => OUTSIDE_CANADA.test(l.replace(/[.,]+$/, '')))) return null

  // Bottom-up: the city/province line is usually just above the postal code.
  for (let i = lines.length - 1; i >= 0; i--) {
    if (POSTAL_ONLY.test(lines[i]) || /^canada\.?$/i.test(lines[i])) continue
    const p = provinceAtEndOfLine(lines[i])
    if (p) return p
  }

  // Single-line addresses: try each comma-separated part from the end.
  if (lines.length === 1) {
    const parts = lines[0].split(',').map((s) => s.trim()).filter(Boolean)
    for (let i = parts.length - 1; i > 0; i--) {
      const p = provinceAtEndOfLine(parts[i])
      if (p) return p
    }
  }

  const postal = address.match(POSTAL)
  if (postal) {
    const letter = postal[1].toUpperCase()
    if (letter === 'X') return /^X0[ABC]/i.test(postal[0]) ? 'NU' : 'NT'
    return POSTAL_LETTER[letter] ?? null
  }
  return null
}
