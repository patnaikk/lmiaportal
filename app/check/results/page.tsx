import Link from 'next/link'
import QRCode from 'qrcode'
import { verifyEmployer } from '@/lib/verify'
import { getRefusalHistory } from '@/lib/refusals'
import RefusalHistory from '@/components/RefusalHistory'
import { findBenchmark, toHourly } from '@/lib/wage-benchmarks'
import { assessOfferPolicy } from '@/lib/policy-flags'
import TrackOnMount from '@/components/TrackOnMount'
import Footer from '@/components/Footer'
import ScrollToTop from '@/components/ScrollToTop'
import Navigation from '@/components/Navigation'
import ServiceCanadaCallCard from '@/components/ServiceCanadaCallCard'
import ShareComponent from '@/components/ShareComponent'
import FeedbackForm from '@/components/FeedbackForm'
import type { Metadata } from 'next'
import type { RiskResult } from '@/lib/types'

const SITE_URL = 'https://lmiacheck.ca'

async function generateQR(url: string): Promise<string> {
  try {
    return await QRCode.toString(url, {
      type: 'svg', margin: 1, width: 120,
      color: { dark: '#111827', light: '#ffffff' },
    })
  } catch {
    return ''
  }
}

interface PageProps {
  searchParams: {
    employer?: string
    province?: string
    city?: string
    job_title?: string
    wage?: string
    wage_period?: string
    offer_months?: string
    lmia_months?: string
    fee?: string
    delivery?: string
  }
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const employer = (searchParams.employer || '').trim()
  return {
    title: employer ? `${employer} — LMIA Offer Check` : 'Offer Check — LMIA Check',
    description: employer
      ? `Full offer analysis for ${employer}: fee legality, wage check, red flags, and LMIA compliance — based on official ESDC data.`
      : 'Analyse a Canadian job offer for illegal fees, below-market wages, and LMIA red flags.',
    openGraph: {
      title: employer ? `${employer} — LMIA Offer Check` : 'Offer Check — LMIA Check',
      description: employer
        ? `Full offer analysis for ${employer}: fee legality, wage check, and LMIA red flags.`
        : 'Analyse a Canadian job offer for illegal fees, below-market wages, and LMIA red flags.',
      siteName: 'LMIA Check',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: employer ? `${employer} — LMIA Offer Check` : 'Offer Check — LMIA Check',
      description: 'Full analysis of a Canadian job offer for LMIA fraud red flags.',
    },
  }
}

// ── Scoring ────────────────────────────────────────────────────────────────

type Severity = 'red' | 'yellow' | 'green'

interface Flag {
  severity: Severity
  title: string
  detail: string
  action: string
  actionUrl?: string
}

type TrafficLight = 'red' | 'yellow' | 'green'

function computeResult(flags: Flag[]): TrafficLight {
  const reds = flags.filter((f) => f.severity === 'red').length
  const yellows = flags.filter((f) => f.severity === 'yellow').length
  if (reds > 0) return 'red'
  if (yellows >= 2) return 'red'
  if (yellows === 1) return 'yellow'
  return 'green'
}

// ── Page ───────────────────────────────────────────────────────────────────

export default async function CheckResultsPage({ searchParams }: PageProps) {
  const employer = (searchParams.employer || '').trim()
  const province = searchParams.province || undefined
  const city = (searchParams.city || '').trim().slice(0, 80)
  const jobTitle = searchParams.job_title || ''
  const wage = searchParams.wage || ''
  const wagePeriod = searchParams.wage_period || 'hourly'
  const offerMonths = searchParams.offer_months ? parseInt(searchParams.offer_months, 10) : null
  const lmiaMonths = searchParams.lmia_months ? parseInt(searchParams.lmia_months, 10) : null
  const fee = searchParams.fee || ''
  const delivery = searchParams.delivery || ''

  if (!employer) {
    return (
      <div className="flex flex-col min-h-screen">
        <Navigation />
        <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-16 flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center mb-5" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">No employer entered</h1>
          <p className="text-sm text-gray-500 max-w-xs mb-6">Fill in the employer name and answer the two questions to run your check.</p>
          <Link href="/check" className="inline-flex items-center gap-2 px-5 py-2.5 bg-gray-900 text-white text-sm font-semibold rounded-xl hover:bg-gray-700 transition-colors">
            Go to checker
          </Link>
        </main>
        <Footer />
      </div>
    )
  }

  // ── Run employer database checks ─────────────────────────────────────────
  const pageParams = new URLSearchParams(
    Object.fromEntries(
      Object.entries({ employer, province: province ?? '', city, job_title: jobTitle, wage,
        wage_period: wagePeriod, offer_months: offerMonths?.toString() ?? '',
        lmia_months: lmiaMonths?.toString() ?? '', fee, delivery }).filter(([, v]) => v)
    )
  ).toString()
  const pageUrl = `${SITE_URL}/check/results?${pageParams}`

  const [employerResult, qrSvg] = await Promise.all([
    verifyEmployer(employer, undefined, province, 'check'),
    generateQR(pageUrl),
  ])
  const refusals = await getRefusalHistory(employer, employerResult)

  // ── Build flags ───────────────────────────────────────────────────────────
  const flags: Flag[] = []

  // Check 1 — Employer on non-compliant list
  if (employerResult.risk === 'RED') {
    const v = employerResult.violatorMatches?.[0]
    flags.push({
      severity: 'red',
      title: 'Employer is on the government non-compliant list',
      detail: v
        ? `${v.business_operating_name} has been found non-compliant with TFWP rules${v.compliance_status === 'INELIGIBLE_UNTIL' ? ` and is banned until ${v.ineligible_until_date}` : ''}. Reasons: ${v.reasons || 'see details below'}.`
        : 'This employer appears on the official ESDC non-compliant employer list.',
      action: 'Do not proceed. Contact IRCC or a licensed consultant before taking any steps.',
      actionUrl: 'https://www.canada.ca/en/employment-social-development/services/foreign-workers/report-abuse.html',
    })
  }

  // Check 2 — Employer has past violation but now eligible
  if (employerResult.risk === 'YELLOW' && employerResult.reason === 'prior_violation_now_eligible') {
    flags.push({
      severity: 'yellow',
      title: 'Employer has a past violation on record',
      detail: 'This employer was previously found non-compliant but has since served their penalty and is now eligible to hire again. Proceed with extra caution.',
      action: 'Ask the employer for written confirmation of their current TFWP standing.',
    })
  }

  // Check 2b — Employer only has Permanent Resident stream LMIAs (not for TFWs)
  if (employerResult.risk === 'YELLOW' && employerResult.reason === 'pr_only_stream') {
    flags.push({
      severity: 'yellow',
      title: "Employer's LMIAs are for Permanent Residents only — not TFWs",
      detail: 'This employer was found in government records, but all their approved LMIAs are under the Permanent Resident Only stream. This type of LMIA cannot be used by temporary foreign workers. An offer claiming to be an LMIA for a TFW from this employer may be fraudulent.',
      action: 'Ask the employer to provide the LMIA number and confirm it is under the Temporary Foreign Worker Program stream, not the Permanent Resident stream.',
    })
  }

  // Check 2c — Only a loose name match; may be a different employer
  if (employerResult.risk === 'YELLOW' && employerResult.reason === 'possible_match') {
    flags.push({
      severity: 'yellow',
      title: 'No exact match — closest record may be a different employer',
      detail: `We could not find this exact employer. The closest government record is ${employerResult.violatorMatches[0]?.business_operating_name || employerResult.positiveMatches[0]?.employer_name || 'a similarly named company'}, which may not be the company on your offer.`,
      action: 'Search again using the exact legal name from your offer letter or contract.',
    })
  }

  // Check 3 — Employer not found in positive LMIA list
  if (employerResult.risk === 'GREY') {
    flags.push({
      severity: 'yellow',
      title: 'Employer not found in government LMIA records',
      detail: 'This employer does not appear in the positive LMIA dataset. This could mean the employer is new, filed under a different legal name, or has never obtained an LMIA.',
      action: 'Ask the employer to provide the legal name on their LMIA and search again. You can also try the numbered company name from your T4 or contract.',
    })
  }

  // Check 4 — Province mismatch
  if (employerResult.risk === 'YELLOW' && employerResult.reason === 'address_mismatch') {
    flags.push({
      severity: 'yellow',
      title: 'Employer province does not match LMIA records',
      detail: `This employer exists in government records, but the LMIA on file is for a different province than ${province || 'the one you specified'}. Scammers sometimes copy real employer names — verify you have the right company.`,
      action: 'Confirm the employer address directly with the company before proceeding.',
    })
  }

  // Check 5 — Fee charged (illegal)
  if (fee === 'yes') {
    flags.push({
      severity: 'red',
      title: 'A fee was charged — this is illegal',
      detail: 'Charging workers for LMIAs or job offers is illegal under Canadian law. Anyone asking you to pay for an LMIA is either scamming you or breaking the law.',
      action: 'Report this immediately to the Canadian Anti-Fraud Centre (1-888-495-8501) and IRCC.',
      actionUrl: 'https://www.canada.ca/en/employment-social-development/services/foreign-workers/report-abuse.html',
    })
  }

  if (fee === 'unsure') {
    flags.push({
      severity: 'yellow',
      title: 'Unclear whether a fee was requested',
      detail: 'Any payment for an LMIA or job placement — whether called a "processing fee", "deposit", or "administrative cost" — is illegal.',
      action: 'If any payment was requested or implied, treat this as a serious red flag. Contact the Canadian Anti-Fraud Centre at 1-888-495-8501.',
    })
  }

  // Check 6 — Delivery: received from recruiter or consultant only
  if (delivery === 'recruiter') {
    flags.push({
      severity: 'yellow',
      title: 'Offer received from a recruiter, not the employer directly',
      detail: 'Receiving an LMIA document from a recruiter without direct contact with the employer is a warning sign. Legitimate employers are the ones who apply for LMIAs — not recruiters.',
      action: 'Contact the employer directly to confirm the offer is genuine before proceeding.',
    })
  }

  if (delivery === 'consultant') {
    flags.push({
      severity: 'yellow',
      title: 'Offer received through an immigration consultant',
      detail: 'LMIAs are issued to employers, not consultants. A consultant passing you an LMIA without you being able to verify it with the employer directly is a red flag.',
      action: 'Verify the consultant is licensed (CICC registry) and confirm the offer directly with the employer.',
      actionUrl: 'https://college-ic.ca/protecting-the-public/find-an-immigration-consultant',
    })
  }

  // Check 7 — Duration mismatch
  if (offerMonths !== null && lmiaMonths !== null && offerMonths !== lmiaMonths) {
    flags.push({
      severity: 'yellow',
      title: `Duration mismatch: ${offerMonths}-month offer vs ${lmiaMonths}-month LMIA`,
      detail: 'The duration on your job offer letter differs from the duration stated on the LMIA document. These should match. Inconsistencies are a known red flag in fraudulent LMIAs.',
      action: 'Ask the employer to clarify and provide written documentation explaining the discrepancy.',
    })
  }

  // Check 8 — Wage too low for the occupation
  if (wage && jobTitle) {
    const benchmark = findBenchmark(jobTitle)
    if (benchmark) {
      const offeredHourly = toHourly(parseFloat(wage), wagePeriod)
      if (!isNaN(offeredHourly) && offeredHourly > 0) {
        if (offeredHourly < benchmark.minHourly * 0.75) {
          flags.push({
            severity: 'red',
            title: `Wage is far below typical for ${benchmark.label}`,
            detail: `The offered wage of $${offeredHourly.toFixed(2)}/hr is significantly below the typical range of $${benchmark.minHourly}–$${benchmark.typicalHourly}/hr for this role in Canada. This level of underpayment is a strong indicator of fraud or labour exploitation.`,
            action: 'Do not accept this offer. Compare against the Job Bank wage report for your occupation and province before proceeding.',
            actionUrl: 'https://www.jobbank.gc.ca/wagereport/occupation',
          })
        } else if (offeredHourly < benchmark.minHourly) {
          flags.push({
            severity: 'yellow',
            title: `Wage is below typical for ${benchmark.label}`,
            detail: `The offered wage of $${offeredHourly.toFixed(2)}/hr is below the typical starting rate of $${benchmark.minHourly}/hr for this role in Canada (median: $${benchmark.typicalHourly}/hr). This may indicate an exploitative offer or a mismatch in the job title.`,
            action: 'Ask the employer to justify the wage in writing. Compare against the Government of Canada Job Bank wage report for your occupation.',
            actionUrl: 'https://www.jobbank.gc.ca/wagereport/occupation',
          })
        }
      }
    }
  }

  // Check 9 — 2026 policy rules: low-wage city restriction + high-wage line
  const parsedWage = wage ? parseFloat(wage) : NaN
  const policy = assessOfferPolicy({
    province,
    city,
    hourlyWage: isNaN(parsedWage) ? undefined : toHourly(parsedWage, wagePeriod),
    jobTitle,
    lmiaMonths,
  })
  flags.push(...policy.flags)

  // ── Overall result ────────────────────────────────────────────────────────
  const overall = computeResult(flags)

  const trafficLight: Record<TrafficLight, { emoji: string; label: string; bg: string; border: string; text: string; sub: string }> = {
    green: {
      emoji: '🟢',
      label: 'Low concern',
      bg: 'bg-green-50',
      border: 'border-green-300',
      text: 'text-green-900',
      sub: 'No red flags detected. This does not confirm the LMIA is authentic — verify directly with Service Canada or your employer before submitting any application.',
    },
    yellow: {
      emoji: '🟡',
      label: 'Some concerns',
      bg: 'bg-yellow-50',
      border: 'border-yellow-300',
      text: 'text-yellow-900',
      sub: 'One or more caution flags were found. Review each flag below before proceeding.',
    },
    red: {
      emoji: '🔴',
      label: 'Serious concerns',
      bg: 'bg-red-50',
      border: 'border-red-300',
      text: 'text-red-900',
      sub: 'One or more serious red flags were detected. Do not submit any application or pay any fee until you have verified this offer through official channels.',
    },
  }

  const tl = trafficLight[overall]

  const provinceNames: Record<string, string> = {
    AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick',
    NL: 'Newfoundland and Labrador', NS: 'Nova Scotia', NT: 'Northwest Territories',
    NU: 'Nunavut', ON: 'Ontario', PE: 'Prince Edward Island',
    QC: 'Quebec', SK: 'Saskatchewan', YT: 'Yukon',
  }

  const wagePeriodLabel: Record<string, string> = {
    hourly: '/hr', monthly: '/mo', annually: '/yr',
  }

  return (
    <div className="flex flex-col min-h-screen">
      <ScrollToTop query={employer} />
      <Navigation />

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6">

        <TrackOnMount
          event="check_result"
          params={{
            verdict: overall,
            employer_risk: employerResult.risk,
            red_flags: flags.filter((f) => f.severity === 'red').length,
            yellow_flags: flags.filter((f) => f.severity === 'yellow').length,
            city_restricted: policy.flags.some((f) => f.title.startsWith('ESDC is not processing')),
            province: province || 'none',
          }}
        />

        {/* Back + summary */}
        <div className="mb-4 flex items-center gap-2 flex-wrap">
          <Link
            href="/check"
            className="text-sm text-red-600 hover:text-red-800 font-semibold flex items-center gap-1"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
            Check again
          </Link>
          <span className="text-gray-300">|</span>
          <span className="text-sm text-gray-600">
            <strong className="text-gray-900">{employer}</strong>
            {city && <>, {city}</>}
            {province && <>, {provinceNames[province] || province}</>}
            {jobTitle && <> · {jobTitle}</>}
          </span>
        </div>

        {/* Traffic light card */}
        <div className={`rounded-2xl border-2 ${tl.border} ${tl.bg} p-5 mb-5`}>
          <div className="flex items-start gap-3">
            <span className="text-3xl leading-none mt-0.5" aria-hidden="true">{tl.emoji}</span>
            <div>
              <p className={`text-xl font-bold ${tl.text}`}>{tl.label}</p>
              <p className={`text-sm mt-1 leading-relaxed ${tl.text} opacity-80`}>{tl.sub}</p>
            </div>
          </div>

          {/* Offer summary chips */}
          <div className="mt-4 flex flex-wrap gap-2">
            {wage && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-gray-200 text-xs text-gray-700 font-medium">
                💰 ${wage}{wagePeriodLabel[wagePeriod] || ''}
              </span>
            )}
            {offerMonths && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-gray-200 text-xs text-gray-700 font-medium">
                📅 {offerMonths}-month offer
              </span>
            )}
            {lmiaMonths && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-gray-200 text-xs text-gray-700 font-medium">
                📋 {lmiaMonths}-month LMIA
              </span>
            )}
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border text-xs font-medium ${
              fee === 'yes' ? 'border-red-300 text-red-700' : 'border-gray-200 text-gray-700'
            }`}>
              {fee === 'yes' ? '⚠️ Fee charged' : fee === 'no' ? '✅ No fee' : '❓ Fee unclear'}
            </span>
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border text-xs font-medium ${
              delivery === 'employer' ? 'border-gray-200 text-gray-700' : 'border-yellow-300 text-yellow-800'
            }`}>
              {delivery === 'employer' ? '✅ From employer' :
               delivery === 'recruiter' ? '⚠️ Via recruiter' :
               delivery === 'consultant' ? '⚠️ Via consultant' : '❓ Source unclear'}
            </span>
          </div>
        </div>

        {/* Flags */}
        {flags.length === 0 ? (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-5">
            <p className="text-sm font-semibold text-green-900 mb-1">All checks passed</p>
            <p className="text-sm text-green-800 leading-relaxed">
              No red flags were detected based on the information you provided. Remember: this tool checks publicly available records only. Always confirm your offer directly with the employer and contact Service Canada if you have any doubts.
            </p>
          </div>
        ) : (
          <div className="space-y-3 mb-5">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">
              {flags.length} flag{flags.length !== 1 ? 's' : ''} found
            </h2>
            {flags.map((flag, i) => (
              <div
                key={i}
                className={`rounded-2xl overflow-hidden shadow-sm ${
                  flag.severity === 'red' ? 'bg-red-50' : 'bg-amber-50'
                }`}
              >
                <div className={`h-0.5 ${flag.severity === 'red' ? 'bg-red-400' : 'bg-amber-400'}`} />
                <div className="flex items-start gap-2 p-4">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${flag.severity === 'red' ? 'bg-red-100' : 'bg-amber-100'}`} aria-hidden="true">
                    {flag.severity === 'red' ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-red-600">
                        <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
                      </svg>
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-amber-600">
                        <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                      </svg>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold ${flag.severity === 'red' ? 'text-red-900' : 'text-yellow-900'}`}>
                      {flag.title}
                    </p>
                    <p className={`text-sm mt-1 leading-relaxed ${flag.severity === 'red' ? 'text-red-800' : 'text-yellow-800'}`}>
                      {flag.detail}
                    </p>
                    <div className={`mt-2.5 text-xs font-semibold uppercase tracking-wide ${flag.severity === 'red' ? 'text-red-700' : 'text-yellow-700'}`}>
                      What to do
                    </div>
                    <p className={`text-sm mt-0.5 leading-relaxed ${flag.severity === 'red' ? 'text-red-800' : 'text-yellow-800'}`}>
                      {flag.action}
                    </p>
                    {flag.actionUrl && (
                      <a
                        href={flag.actionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`mt-2 inline-flex items-center gap-1 text-xs font-semibold underline ${flag.severity === 'red' ? 'text-red-700 hover:text-red-900' : 'text-yellow-700 hover:text-yellow-900'}`}
                      >
                        Official link →
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Policy notes — informational, never affect the traffic light */}
        {policy.notes.length > 0 && (
          <div className="space-y-3 mb-5">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Good to know</h2>
            {policy.notes.map((note, i) => (
              <div key={i} className="p-4 bg-indigo-50 rounded-2xl">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center flex-shrink-0" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4F46E5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-indigo-900">{note.title}</p>
                    <p className="text-sm text-indigo-800 mt-1 leading-relaxed">{note.detail}</p>
                    {note.href && (
                      note.href.startsWith('/') ? (
                        <Link href={note.href} className="mt-2 inline-flex text-xs font-semibold text-indigo-700 underline hover:text-indigo-900">
                          {note.hrefLabel || 'Learn more'} →
                        </Link>
                      ) : (
                        <a href={note.href} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex text-xs font-semibold text-indigo-700 underline hover:text-indigo-900">
                          {note.hrefLabel || 'Official link'} →
                        </a>
                      )
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Employer match details (if found in positive list) */}
        {employerResult.positiveMatches.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-xl p-4 mb-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Employer found in government records</h2>
            <div className="space-y-2">
              {employerResult.positiveMatches.slice(0, 3).map((m, i) => (
                <div key={i} className="text-xs text-gray-600 bg-gray-50 rounded-lg px-3 py-2">
                  <span className="font-medium text-gray-800">{m.employer_name}</span>
                  {m.address && <> · {m.address}</>}
                  {m.province && <> · {m.province}</>}
                  {m.occupation_title && <> · {m.occupation_title}</>}
                  {m.program_stream && <> · <span className="text-blue-700">{m.program_stream}</span></>}
                </div>
              ))}
            </div>
          </div>
        )}

        {refusals && (
          <div className="mb-5">
            <RefusalHistory history={refusals} employerName={employerResult.positiveMatches[0]?.employer_name || employer} />
          </div>
        )}

        {/* Google search link */}
        <div className="bg-white border border-gray-200 rounded-xl p-4 mb-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-1">Verify employer web presence</h2>
          <p className="text-xs text-gray-500 mb-3">Does a real business come up? Look for a working website, reviews, and a physical address.</p>
          <a
            href={`https://www.google.com/search?q=${encodeURIComponent(employer + (province ? ' ' + province : ''))}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            Search &ldquo;{employer}{province ? ` ${province}` : ''}&rdquo; on Google
          </a>
        </div>

        {/* Key resources */}
        <div className="bg-white border border-gray-200 rounded-xl p-4 mb-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Useful resources</h2>
          <div className="space-y-2 text-sm">
            <a href="https://www.canada.ca/en/employment-social-development/services/foreign-workers/report-abuse.html" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-blue-700 hover:text-blue-900 hover:underline">
              <span>📞</span> Report TFWP abuse — ESDC
            </a>
            <a href="https://www.antifraudcentre-centreantifraude.ca/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-blue-700 hover:text-blue-900 hover:underline">
              <span>🚨</span> Canadian Anti-Fraud Centre (1-888-495-8501)
            </a>
            <a href="https://college-ic.ca/protecting-the-public/find-an-immigration-consultant" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-blue-700 hover:text-blue-900 hover:underline">
              <span>🔎</span> Verify a licensed immigration consultant (CICC)
            </a>
            {overall !== 'red' && (
              <a
                href="https://buildcreditcanada.ca/tools.html?utm_source=lmiacheck&utm_medium=referral&utm_campaign=check-results"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-blue-700 hover:text-blue-900 hover:underline"
              >
                <span>🇨🇦</span> Free financial tools for newcomers — buildcreditcanada.ca
              </a>
            )}
          </div>
        </div>

        {/* Service Canada verification call */}
        <ServiceCanadaCallCard />

        {/* PDF download */}
        <div className="mt-4 p-5 card-elevated">
          <p className="text-sm font-semibold text-gray-900 mb-1">Download &amp; Print</p>
          <p className="text-xs text-gray-500 mb-3">
            Save this result as a PDF to share with family or for your records.
          </p>
          <a
            href={`/api/download-result?employer=${encodeURIComponent(employer)}${province ? `&province=${encodeURIComponent(province)}` : ''}`}
            download
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gray-900 rounded-xl hover:bg-gray-700 transition-colors"
            aria-label="Download result as PDF"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Download PDF
          </a>
        </div>

        {/* Share */}
        <ShareComponent
          riskResult={overall.toUpperCase() as RiskResult}
          qrSvg={qrSvg}
        />

        {/* Feedback */}
        <FeedbackForm employerQuery={employer} />

        {/* Disclaimer */}
        <p className="text-xs text-gray-400 text-center leading-relaxed mt-6">
          Results are based on publicly available Government of Canada data and user-provided information. This tool does not access real-time ESDC systems and cannot confirm or deny the authenticity of any specific LMIA. When in doubt, contact Service Canada directly.
        </p>

        {/* Bottom padding so floating button never overlaps content */}
        <div className="h-20" aria-hidden="true" />
      </main>

      {/* Floating PDF download button */}
      <a
        href={`/api/download-result?employer=${encodeURIComponent(employer)}${province ? `&province=${encodeURIComponent(province)}` : ''}`}
        download
        aria-label="Download result as PDF"
        className="fixed bottom-5 right-4 z-50 flex items-center gap-2 px-3 py-3 sm:px-4 bg-gray-900 text-white text-sm font-semibold rounded-full shadow-lg hover:bg-gray-700 active:scale-95 transition-all"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="7 10 12 15 17 10"/>
          <line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        <span className="hidden sm:inline">Save PDF</span>
      </a>

      <Footer />
    </div>
  )
}
