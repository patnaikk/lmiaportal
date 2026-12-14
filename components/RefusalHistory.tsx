import type { RefusalHistory as Refusals } from '@/lib/refusals'
import { formatQuarter } from '@/lib/quarters'

export default function RefusalHistory({ history, employerName }: { history: Refusals; employerName: string }) {
  const { rows, totalRefusedLmias, totalRefusedPositions } = history
  const shown = rows.slice(0, 5)
  return (
    <div className="p-5 bg-slate-50 rounded-2xl">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-slate-200 flex items-center justify-center flex-shrink-0">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" />
          </svg>
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">
            Refused LMIA history: {totalRefusedLmias} {totalRefusedLmias === 1 ? 'application' : 'applications'}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            ESDC&rsquo;s published list shows {employerName} was refused for {totalRefusedPositions}{' '}
            {totalRefusedPositions === 1 ? 'position' : 'positions'} since {formatQuarter(rows[rows.length - 1].quarter)}.
            A refusal is not a finding of wrongdoing. LMIAs are refused for many reasons, such as wage level or the
            labour-market test. It is a reason to ask the employer what happened, not a verdict.
          </p>
          <ul className="mt-3 space-y-1.5">
            {shown.map((r, i) => (
              <li key={i} className="text-xs text-slate-700">
                <span className="font-medium">{formatQuarter(r.quarter)}</span>
                {' · '}{r.occupation_title || 'Occupation not listed'}
                {r.program_stream ? ` · ${r.program_stream}` : ''}
                {' · '}{r.refused_positions} {r.refused_positions === 1 ? 'position' : 'positions'}
              </li>
            ))}
          </ul>
          {rows.length > shown.length && (
            <p className="text-xs text-slate-500 mt-2">and {rows.length - shown.length} more entries.</p>
          )}
          <p className="text-[11px] text-slate-400 mt-3">Source: ESDC Negative LMIA Employers List (open.canada.ca).</p>
        </div>
      </div>
    </div>
  )
}
