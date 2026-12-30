import Link from 'next/link'
import { toSlug } from '@/lib/slug'
import { extractProvinceFromAddress } from '@/lib/province'
import { formatUpdateDate, getRecentChanges, type ChangedEmployer } from '@/lib/latest-changes'

function Row({ employer, label }: { employer: ChangedEmployer; label: string }) {
  return (
    <li>
      <Link href={`/employer/${toSlug(employer.name)}`} className="flex items-center justify-between gap-3 py-2 group">
        <span className="min-w-0 text-sm font-medium text-gray-900 group-hover:underline">
          {employer.name}
          <span className="text-xs font-normal text-gray-500">
            {' '}· {employer.province || extractProvinceFromAddress(employer.address) || 'Canada'}
          </span>
        </span>
        <span className={`flex-shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold ${employer.ineligible ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>
          {label}
        </span>
      </Link>
    </li>
  )
}

export default async function LatestChangesSection() {
  const { latestAt, added, becameIneligible } = await getRecentChanges()
  if (!latestAt) return null

  const barred = added.filter((e) => e.ineligible)
  const stillEligible = added.filter((e) => !e.ineligible)

  return (
    <section id="latest-changes" className="scroll-mt-24 p-5 bg-amber-50 rounded-2xl mb-4">
      <h2 className="text-sm font-semibold text-amber-950 mb-1">
        Latest changes · {formatUpdateDate(latestAt)} update
      </h2>
      <ul className="divide-y divide-amber-100">
        {barred.map((e, i) => <Row key={`a${i}`} employer={e} label="Added · ineligible" />)}
        {becameIneligible.map((e, i) => <Row key={`c${i}`} employer={e} label="Now ineligible" />)}
      </ul>
      {stillEligible.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer text-xs font-semibold text-amber-800 py-1">
            {stillEligible.length} added {stillEligible.length === 1 ? 'employer is' : 'employers are'} still eligible to hire
          </summary>
          <ul className="divide-y divide-amber-100">
            {stillEligible.map((e, i) => <Row key={`e${i}`} employer={e} label="Added · eligible" />)}
          </ul>
        </details>
      )}
    </section>
  )
}
