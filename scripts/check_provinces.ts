/**
 * Runs lib/province.ts over every row in `violators` and lists each address it
 * can't place in a province, plus the per-province count for recent months.
 * Read-only.
 *
 *   node_modules/.bin/tsc scripts/check_provinces.ts lib/province.ts --outDir /tmp/prov \
 *     --module commonjs --target es2020 --esModuleInterop --skipLibCheck
 *   set -a; source .env.local; set +a
 *   NODE_PATH=$PWD/node_modules node /tmp/prov/scripts/check_provinces.js [2026-10 2026-09 ...]
 *
 * Expected unresolved rows: US addresses, "No registered address", and the odd
 * ESDC typo ("Scotland, OB"). Anything else is a parser gap worth fixing.
 */
import { createClient } from '@supabase/supabase-js'
import { extractProvinceFromAddress } from '../lib/province'

type Row = { id: number; business_operating_name: string; address: string | null; province: string | null; decision_date: string | null; removed_from_source: string | null }

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SERVICE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and a Supabase key (source .env.local)')
  const db = createClient(url, key)

  // PostgREST caps responses at 1000 rows, so page through.
  const rows: Row[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('violators')
      .select('id, business_operating_name, address, province, decision_date, removed_from_source')
      .order('id').range(from, from + 999)
    if (error) throw error
    rows.push(...(data as Row[]))
    if (!data || data.length < 1000) break
  }

  const unresolved = rows.filter((r) => !r.province && !extractProvinceFromAddress(r.address))
  console.log(`${rows.length} rows, ${unresolved.length} without a province:`)
  for (const r of unresolved) console.log(`  #${r.id} ${r.business_operating_name} — ${(r.address ?? '').replace(/\n/g, ' / ')}`)

  for (const month of process.argv.slice(2)) {
    const counts: Record<string, number> = {}
    for (const r of rows) {
      if (r.removed_from_source || !(r.decision_date ?? '').startsWith(month)) continue
      const p = r.province || extractProvinceFromAddress(r.address) || 'Unknown'
      counts[p] = (counts[p] ?? 0) + 1
    }
    const line = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${p} ${n}`).join(' · ')
    console.log(`${month}: ${line}`)
  }
}

main().catch((e) => { console.error(e); process.exit(1) })
