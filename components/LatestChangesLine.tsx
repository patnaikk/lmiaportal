import Link from 'next/link'
import { describeChanges, formatUpdateDate, getRecentChanges } from '@/lib/latest-changes'

export default async function LatestChangesLine() {
  const changes = await getRecentChanges()
  if (!changes.latestAt) return null
  const { title, detail } = describeChanges(changes)

  return (
    <div className="max-w-2xl mx-auto w-full px-4 pt-2">
      <Link
        href="/banned#latest-changes"
        className="flex items-center gap-3 bg-amber-50 rounded-xl px-3 py-2.5 hover:bg-amber-100/70 transition-colors"
      >
        <span className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B45309" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" /><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
            <path d="M21 3v5h-5" /><path d="M3 21v-5h5" />
          </svg>
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[13px] font-semibold text-amber-950 leading-snug">
            {formatUpdateDate(changes.latestAt)} update: {title}
          </span>
          {detail && <span className="block text-xs text-amber-800 mt-0.5">{detail}</span>}
        </span>
        <span className="text-xs font-semibold text-amber-800 whitespace-nowrap">See list →</span>
      </Link>
    </div>
  )
}
