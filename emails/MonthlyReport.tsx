import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components'
import * as React from 'react'
import { RESTRICTED_CMAS_TO_2027_01_07 } from '@/lib/policy-changes'

/**
 * Subject line for the current issue. Lives here, beside the copy it belongs
 * to, because it was previously duplicated in the send route and the preview
 * page and silently drifted out of sync between them.
 */
export const SUBJECT = 'October 2026: a record 131 employers penalised \u2014 12 banned, $2.8 million in fines'

export interface BanHighlight {
  name: string
  penalty: string // e.g. "$90,000"
  note?: string // e.g. "largest penalty"
  url?: string // deep link to the employer's page on the site
}

export interface ProvinceCount {
  province: string
  count: number
}

export interface ReportStat {
  value: string
  label: string
}

export interface RuleChangeCities {
  province: string
  cities: string[]
}

/**
 * A government rule change worth a card of its own. Optional: most months won't
 * have one, and the card disappears when `paragraphs` is empty.
 */
export interface RuleChange {
  eyebrow: string
  title: string
  paragraphs: string[]
  /** Grouped city list, e.g. the restricted-CMA list. Omit for a text-only rule change. */
  cityGroups?: RuleChangeCities[]
  linkUrl: string
  linkLabel: string
}

const PROVINCE_NAMES: Record<string, string> = {
  NL: 'Newfoundland and Labrador', NS: 'Nova Scotia', NB: 'New Brunswick', QC: 'Quebec',
  ON: 'Ontario', MB: 'Manitoba', SK: 'Saskatchewan', AB: 'Alberta', BC: 'British Columbia',
}

/** Groups "Toronto, ON" style entries by province, keeping list order. "ON/QC" files under the first. */
function groupCitiesByProvince(entries: readonly string[]): RuleChangeCities[] {
  const groups: RuleChangeCities[] = []
  for (const entry of entries) {
    const i = entry.lastIndexOf(', ')
    const code = entry.slice(i + 2).split('/')[0]
    const province = PROVINCE_NAMES[code] ?? code
    let g = groups.find((x) => x.province === province)
    if (!g) groups.push((g = { province, cities: [] }))
    g.cities.push(entry.slice(0, i))
  }
  return groups
}

export interface MonthlyReportProps {
  monthLabel?: string
  newBansCount?: number
  topProvince?: string
  expiringCount?: number
  highlights?: BanHighlight[]
  reportUrl?: string
  siteUrl?: string
  unsubscribeUrl?: string
  helpOrgName?: string
  helpOrgUrl?: string
  logoUrl?: string
  patternText?: string
  positiveCount?: string
  positiveQuarter?: string
  expiringNextMonthCount?: number
  nextMonthLabel?: string
  provincialBreakdown?: ProvinceCount[]
  /**
   * Eyebrow above the province table. Defaults to bans; override when the
   * month's breakdown counts something else (August 2026 had no bans at all,
   * so its table counts fined employers).
   */
  provincialBreakdownLabel?: string
  highlightsLabel?: string
  highlightsNote?: string
  previewText?: string
  scamTitle?: string
  scamParagraphs?: string[]
  sinceLastIssueParagraphs?: string[]
  headsUpText?: string
  /**
   * Employers named under the "heads up" line — normally the bans ending soon.
   * Same row treatment as `highlights` but with a neutral dot: these are not
   * new enforcement, they are employers becoming free to hire again.
   */
  headsUpHighlights?: BanHighlight[]
  /**
   * The three figures in the report card's stat row. Defaults to
   * bans / top province / expiring, which is the right summary in a month
   * whose story is bans. It is not always. August 2026 had 29 fines totalling
   * $627,750 and zero bans: the default row would have read "0 — 0" and made
   * the heaviest fine month since March look like nothing happened. Override
   * it so the row leads with whatever the month actually did.
   */
  stats?: ReportStat[]
  ruleChange?: RuleChange | null
  /**
   * A new quarter of approved-LMIA data. When set, replaces the evergreen
   * "Looking for legitimate work?" line with a full card for that month only.
   * Same shape as RuleChange; cityGroups is ignored.
   */
  dataUpdate?: RuleChange | null
}

const defaults: Required<Omit<MonthlyReportProps, 'highlights' | 'headsUpHighlights' | 'stats' | 'ruleChange' | 'dataUpdate'>> & {
  ruleChange: RuleChange | null
  dataUpdate: RuleChange | null
  highlights: BanHighlight[]
  headsUpHighlights: BanHighlight[]
  stats: ReportStat[]
} = {
  // DRAFT 2026-11-15 for the October 2026 issue. Every figure comes from the live ESDC feed after a fresh
  // sync on 2026-11-15 (1,556 records; DB = feed). October has 131 decisions: 12 bans, 119 fines, $2,810,250.
  // ESDC publishes late and status flips (fine -> unpaid) keep coming, so RE-PULL buildMonthlyReport('2026-10')
  // on send day and re-check every count, total and named employer below.
  // Re-checked 2026-11-18 against the live feed (1,559 records): totals unchanged, but 6 Oct-08 fines flipped to
  // unpaid (1332616 BC, 1274185 BC, Divine Roadline, Habesha, KFC Wabamun, Fine Craft Kitchens). Copy updated.
  monthLabel: 'October 2026',
  newBansCount: 12,
  topProvince: 'ON',
  expiringCount: 2,
  stats: [
    { value: '131', label: 'Employers penalised' },
    { value: '12', label: 'New hiring bans' },
    { value: '$2.81M', label: 'In penalties' },
  ],
  highlights: [
    {
      name: 'Groupe AMS',
      penalty: '$198,250',
      note: 'Boisbriand, QC — fined, the largest penalty this month; was not actually operating the business, job not as offered, broke employment law',
      url: 'https://lmiacheck.ca/employer/groupe-ams',
    },
    {
      name: '1332616 BC Ltd.',
      penalty: '$179,000',
      note: 'Surrey, BC — fined, now listed as unpaid, so it cannot hire; was not actually operating the business, pay or conditions did not match the offer, no health insurance for workers',
      url: 'https://lmiacheck.ca/employer/1332616-bc-ltd',
    },
    {
      name: '1142471 BC Ltd.',
      penalty: '$156,000',
      note: 'Chilliwack, BC — banned until October 2027; pay or conditions did not match the offer, no health insurance for workers',
      url: 'https://lmiacheck.ca/employer/1142471-bc-ltd',
    },
    {
      name: '1274185 BC Ltd.',
      penalty: '$135,000',
      note: 'Surrey, BC — fined, now listed as unpaid, so it cannot hire; was not actually operating the business, no health insurance for workers',
      url: 'https://lmiacheck.ca/employer/1274185-bc-ltd',
    },
    {
      name: 'Fresh Flora Greenhouse Ltd.',
      penalty: '$131,000',
      note: 'Edmonton, AB — fined; was not actually operating the business the workers were hired for',
      url: 'https://lmiacheck.ca/employer/fresh-flora-greenhouse-ltd',
    },
  ],
  highlightsLabel: 'OCTOBER DECISIONS · 12 BANNED · 119 FINED',
  highlightsNote:
    'October was the busiest month on the government’s list, which goes back to 2016. 131 employers were penalised, nearly double the previous high and seven times September. Twelve were banned from hiring foreign workers, four of them for five years. The other 119 were fined. A fined employer that does not pay loses the right to hire. Six of October’s fines, including two of the five largest below, are already listed as unpaid, so those six employers cannot hire foreign workers. Most fines were small (80 of the 131 were $10,000 or less), but seven were over $100,000. The five largest penalties are below. All 131 are on the site.',
  reportUrl: 'https://lmiacheck.ca/reports/2026-10',
  siteUrl: 'https://lmiacheck.ca',
  unsubscribeUrl: 'https://lmiacheck.ca/unsubscribe',
  helpOrgName: 'Migrant Workers Alliance for Change',
  helpOrgUrl: 'https://migrantworkersalliance.org',
  logoUrl: 'https://lmiacheck.ca/email/canada-flag.png',
  patternText:
    '47 of October’s 131 employers were penalised because they were not actually operating the business the worker was hired for. That covers four of the five largest penalties and $1.68 million, about 60% of all penalties this month. In plain words, the job was on paper only. The worker arrives and the restaurant, farm or trucking company is not running, or it never needed them. A worker in that position can end up unpaid, or pressured into illegal work elsewhere to “repay” the employer. You can check before you go. Look the business address up on a map, including street view. Ask for a video call from the workplace during working hours. Search the company name on your provincial business registry. Ask the employer what you will do on your first day and who you will report to. A real employer can answer all of this easily. If they get vague, or annoyed that you asked, take that seriously.',
  previewText:
    'The busiest month on the government’s list: 131 employers penalised. Plus the job that exists only on paper, and 6,500 employers newly approved to hire.',
  scamTitle: 'Selling “LMIA jobs” for Express Entry points after the November 3 change',
  scamParagraphs: [
    'Express Entry changed on November 3, 2026, and job offers count again, but only for well-paid jobs. A full-time job offer lasting at least a year in a high-wage occupation can add 50, 70 or 100 points, depending on how far above the median wage it pays. A low-wage job offer adds nothing. You also no longer need an LMIA for an Express Entry job offer. And you get points for a job offer or for Canadian work experience, whichever is higher, never both.',
    'Expect scammers to use the change. Someone selling you an “LMIA job” for Express Entry points is selling something you don’t need: the LMIA isn’t required, and a low-wage job earns no points. An immigration officer also checks that the offer is genuine. Buying a job is never legal either: an employer can’t charge you for an LMIA or for recruitment. A job you paid for is often tied to a business that isn’t really operating, the pattern behind most of this month’s penalties. If anyone asks you for money in exchange for a job offer, an LMIA or “points”, keep the messages and receipts and don’t pay.',
  ],
  sinceLastIssueParagraphs: [
    'Last month we reported 2 bans and 16 fines for September. Six of those 16 fined employers are now listed as “Ineligible – unpaid monetary penalty”, owing $455,250 between them. That includes the largest fine we named, 1366043 BC Ltd. ($268,000), and Ô Saine Terre ($127,750). It is the same thing that happened to August’s employers. A fine on the day we write to you can be a ban a few weeks later.',
    'Polar Bear Ice Services (Surrey, BC) and Résidence Le Coulongeois (Québec City) reached the end of their ban periods on October 25 and 31. The government list still shows each one as “Ineligible until” those dates, which have now passed. Unlike Kowalski Accounting and Rock Rover Transport in September, neither has been moved to “unpaid penalty”. ESDC does not publish whether a fine has been paid, so we can’t confirm it. Unless the list changes, both can hire again. Kowalski and Rock Rover are still listed as unpaid and still cannot hire.',
  ],
  headsUpText:
    'Two employers listed under personal names, not businesses, reached the end of their five-year bans in November. In December, two businesses’ bans are due to end. Onoway Petro Canada in Onoway, AB on December 2: its one-year ban included a finding of abuse in the workplace. Les Constructions Gaballero in Saint-Jean-sur-Richelieu, QC on December 14, after a five-year ban. Each can hire again only if its fine has been paid. A past ban is a reason for extra care, never reassurance.',
  headsUpHighlights: [
    {
      name: 'Onoway Petro Canada',
      penalty: '$32,500',
      note: 'Onoway, AB — ban period ends 2 December; included a finding of abuse in the workplace',
      url: 'https://lmiacheck.ca/employer/onoway-petro-canada',
    },
    {
      name: 'Les Constructions Gaballero',
      penalty: '$51,250',
      note: 'Saint-Jean-sur-Richelieu, QC — five-year ban ends 14 December; pay or conditions did not match the offer',
      url: 'https://lmiacheck.ca/employer/les-constructions-gaballero',
    },
  ],
  // No new rule news in October; the restricted-city list runs to 2027-01-07 and ESDC publishes the next on 2027-01-08.
  ruleChange: null,
  dataUpdate: {
    eyebrow: 'NEW GOVERNMENT DATA · APRIL TO JUNE 2026',
    title: '6,500 employers approved to hire foreign workers in April–June 2026',
    paragraphs: [
      'On October 30 the government published its list of employers approved for LMIAs from April to June 2026. It is now searchable on our site: 9,066 approved LMIAs for 21,515 positions at about 6,500 employers. Most were farm jobs. Harvesting labourers alone made up 7,509 positions, followed by livestock labourers, nursery and greenhouse workers, and truck drivers. Quebec had the most positions (7,771), then Ontario (5,683) and British Columbia (3,850).',
      'Low-wage approvals fell by more than a third from the quarter before, from 8,009 positions to 4,980. Fewer low-wage jobs are being approved, so be wary of anyone who promises you one.',
      'An approval is not a clean record. At least three employers on this April–June approval list were fined in October. Oxford Berry Farm (Oxford, NS) was fined $9,000, partly because pay or conditions did not match the offer. Vancouver Freeze Dry (Langley, BC) was fined $10,000 for not handing over documents. Worldwide Satellite (Bradford, ON) was fined $13,000 for both. An approval tells you the job was approved, not how the employer treated its workers afterwards. Check the penalty list too, even for an employer you know was approved.',
    ],
    linkUrl: 'https://lmiacheck.ca',
    linkLabel: 'Check any employer — free',
  },
  positiveCount: '43,000',
  positiveQuarter: 'January 2025 to June 2026',
  expiringNextMonthCount: 2,
  nextMonthLabel: 'December',
  provincialBreakdownLabel: 'EMPLOYERS PENALISED BY PROVINCE',
  provincialBreakdown: [
    // Hand-checked 2026-11-15: reports.ts's address parser misses "Gatineau, Québec", "Edmonton AB" (no comma) and
    // "Lawrencetown, NS", so its own table says AB22/QC9/NS3. Of the 131, one has no address and one is in Minnesota.
    { province: 'ON', count: 48 },
    { province: 'BC', count: 31 },
    { province: 'AB', count: 23 },
    { province: 'QC', count: 10 },
    { province: 'SK', count: 5 },
    { province: 'NB', count: 5 },
    { province: 'NS', count: 4 },
    { province: 'MB', count: 2 },
    { province: 'NT', count: 1 },
  ],
}


function Eyebrow({ children, color = '#9ca3af' }: { children: React.ReactNode; color?: string }) {
  return <Text style={{ ...eyebrow, color }}>{children}</Text>
}

function withUtm(url: string, content: string, campaign: string): string {
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}utm_source=newsletter&utm_medium=email&utm_campaign=${campaign}&utm_content=${content}`
}

export default function MonthlyReport(props: MonthlyReportProps) {
  const p = {
    ...defaults,
    ...props,
    highlights: props.highlights ?? defaults.highlights,
    headsUpHighlights: props.headsUpHighlights ?? defaults.headsUpHighlights,
    stats: props.stats ?? defaults.stats,
    provincialBreakdown: props.provincialBreakdown ?? defaults.provincialBreakdown,
    ruleChange: props.ruleChange === undefined ? defaults.ruleChange : props.ruleChange,
    dataUpdate: props.dataUpdate === undefined ? defaults.dataUpdate : props.dataUpdate,
  }
  const campaign = `monthly_${p.monthLabel.toLowerCase().replace(/\s+/g, '_')}` // e.g. monthly_may_2026
  const reportHref = withUtm(p.reportUrl, 'report', campaign)
  const siteHref = withUtm(p.siteUrl, 'cta', campaign)

  return (
    <Html lang="en">
      <Head />
      <Preview>{p.previewText}</Preview>
      <Body style={body}>
        <Container style={container}>
          {/* Brand header — white, airy, hairline divider */}
          <Section style={header}>
            <table width="100%" cellPadding={0} cellSpacing={0} role="presentation">
              <tr>
                <td style={{ verticalAlign: 'middle' }}>
                  <table cellPadding={0} cellSpacing={0} role="presentation">
                    <tr>
                      <td style={{ verticalAlign: 'middle', paddingRight: '8px' }}>
                        <Img src={p.logoUrl} width="30" height="15" alt="Canada" style={{ display: 'block', borderRadius: '2px' }} />
                      </td>
                      <td style={{ verticalAlign: 'middle' }}>
                        <Text style={wordmark}>LMIA Check</Text>
                      </td>
                    </tr>
                  </table>
                </td>
                <td style={{ textAlign: 'right', verticalAlign: 'middle' }}>
                  <Link href={`${p.siteUrl}/help/i-paid`} style={headerLink}>
                    Need help?
                  </Link>
                </td>
              </tr>
            </table>
          </Section>
          <div style={hairline} />

          {/* Hero / welcome */}
          <Section style={hero}>
            <Eyebrow color="#6b7280">MONTHLY ENFORCEMENT REPORT · {p.monthLabel.toUpperCase()}</Eyebrow>
            <Heading style={h1}>Know before you sign.</Heading>
            <Text style={lead}>
              You signed up to see which Canadian employers have been caught breaking foreign-worker
              rules — pulled directly from the official Government of Canada (ESDC) record, so you have
              the facts before you accept a job offer.
            </Text>
          </Section>

          {/* Honest caveat — subtle gray card */}
          <Section style={outer}>
            <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={{ ...card, backgroundColor: '#f9fafb' }}>
              <tr>
                <td style={cardPad}>
                  <Text style={cardText}>
                    <strong>One honest thing:</strong> this list only shows employers who got{' '}
                    <em>caught</em>. If an employer isn&rsquo;t on it, that doesn&rsquo;t mean
                    they&rsquo;re safe — only that they haven&rsquo;t been caught yet. Use it as one
                    tool, not a guarantee.
                  </Text>
                </td>
              </tr>
            </table>
          </Section>

          {/* Scam warning — amber card */}
          <Section style={outer}>
            <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={{ ...card, backgroundColor: '#fffbeb' }}>
              <tr>
                <td style={cardPad}>
                  <Eyebrow color="#b45309">WARNING · SCAM OF THE MONTH</Eyebrow>
                  <Heading style={h2}>{p.scamTitle}</Heading>
                  {p.scamParagraphs.map((para, i) => (
                    <Text
                      key={i}
                      style={{ ...cardText, marginBottom: i === p.scamParagraphs.length - 1 ? 0 : 12 }}
                    >
                      {para}
                    </Text>
                  ))}
                </td>
              </tr>
            </table>
          </Section>

          {/* Enforcement report — echoes the site's signature report card */}
          <Section style={outer}>
            <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={reportCard}>
              {/* Red header bar */}
              <tr>
                <td style={reportHeader}>
                  <table width="100%" cellPadding={0} cellSpacing={0} role="presentation">
                    <tr>
                      <td style={{ verticalAlign: 'middle' }}>
                        <Text style={reportHeaderEyebrow}>ENFORCEMENT REPORT</Text>
                        <Text style={reportHeaderTitle}>{p.monthLabel}</Text>
                      </td>
                      <td style={{ textAlign: 'right', verticalAlign: 'middle' }}>
                        <Link href={reportHref} style={reportHeaderPill}>Full report &rsaquo;</Link>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
              {/* Stats row */}
              <tr>
                <td style={{ padding: 0 }}>
                  <table width="100%" cellPadding={0} cellSpacing={0} role="presentation">
                    <tr>
                      {p.stats.map((s, i) => (
                        <td
                          key={i}
                          style={i === 0 ? statCell : { ...statCell, borderLeft: '1px solid #f1f1f1' }}
                        >
                          <Text style={statNum}>{s.value}</Text>
                          <Text style={statLabel}>{s.label}</Text>
                        </td>
                      ))}
                    </tr>
                  </table>
                </td>
              </tr>
              {/* Newly banned list */}
              <tr>
                <td style={{ padding: '16px 22px 20px' }}>
                  <Text style={listEyebrow}>{p.highlightsLabel}</Text>
                  {p.highlightsNote && (
                    <Text style={{ ...cardText, fontSize: '13px', color: '#6b7280', margin: '0 0 12px' }}>
                      {p.highlightsNote}
                    </Text>
                  )}
                  {p.highlights.map((b, i) => (
                    <table key={i} width="100%" cellPadding={0} cellSpacing={0} role="presentation">
                      <tr>
                        <td style={{ width: '16px', verticalAlign: 'top' }}>
                          <div style={redDot} />
                        </td>
                        <td style={bannedName}>
                          {b.url ? (
                            <Link href={withUtm(b.url, 'employer', campaign)} style={{ color: '#1f2937', textDecoration: 'underline' }}>
                              {b.name}
                            </Link>
                          ) : (
                            b.name
                          )}
                          {b.note ? <span style={rowNote}> · {b.note}</span> : null}
                        </td>
                        <td style={bannedPenalty}>{b.penalty}</td>
                      </tr>
                    </table>
                  ))}
                  <Text style={{ ...muted, marginTop: '10px', fontStyle: 'normal' }}>
                    Source: Government of Canada non-compliant employer list.
                  </Text>
                </td>
              </tr>
            </table>

            {p.headsUpText ? (
              <>
                <Text style={{ ...cardText, marginTop: '16px', marginBottom: '4px' }}>{p.headsUpText}</Text>
                {p.headsUpHighlights.length > 0 && (
                  <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={{ marginTop: '10px' }}>
                    {p.headsUpHighlights.map((b, i) => (
                      <tr key={i}>
                        <td style={{ width: '16px', verticalAlign: 'top' }}>
                          <div style={amberDot} />
                        </td>
                        <td style={bannedName}>
                          {b.url ? (
                            <Link href={withUtm(b.url, 'expiring', campaign)} style={{ color: '#1f2937', textDecoration: 'underline' }}>
                              {b.name}
                            </Link>
                          ) : (
                            b.name
                          )}
                          {b.note ? <span style={rowNote}> · {b.note}</span> : null}
                        </td>
                        <td style={bannedPenalty}>{b.penalty}</td>
                      </tr>
                    ))}
                  </table>
                )}
              </>
            ) : (
              <Text style={{ ...cardText, marginTop: '16px', marginBottom: '4px' }}>
                <strong>Heads up for {p.nextMonthLabel}:</strong> {p.expiringNextMonthCount} employer
                {p.expiringNextMonthCount === 1 ? '’s' : 's’'} bans end in {p.nextMonthLabel},
                so they&rsquo;ll be allowed to hire again. A past ban means be <em>extra</em> careful —
                never reassured.{' '}
                <Link href={reportHref} style={inlineLink}>See who &rsaquo;</Link>
              </Text>
            )}
          </Section>

          {/* Since our last issue — follow-up on last month's story */}
          {p.sinceLastIssueParagraphs.length > 0 && (
            <Section style={outer}>
              <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={{ ...card, backgroundColor: '#f9fafb' }}>
                <tr>
                  <td style={cardPad}>
                    <Eyebrow color="#6b7280">SINCE OUR LAST ISSUE</Eyebrow>
                    {p.sinceLastIssueParagraphs.map((para, i) => (
                      <Text
                        key={i}
                        style={{ ...cardText, marginBottom: i === p.sinceLastIssueParagraphs.length - 1 ? 0 : 12 }}
                      >
                        {para}
                      </Text>
                    ))}
                  </td>
                </tr>
              </table>
            </Section>
          )}
          {/* Provincial breakdown */}
          {p.provincialBreakdown.length > 0 && (
            <Section style={outer}>
              <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={{ ...card, backgroundColor: '#f9fafb' }}>
                <tr>
                  <td style={cardPad}>
                    <Eyebrow color="#6b7280">{p.provincialBreakdownLabel} · {p.monthLabel.toUpperCase()}</Eyebrow>
                    <table width="100%" cellPadding={0} cellSpacing={0} role="presentation">
                      {p.provincialBreakdown.map((row, i) => {
                        const maxCount = Math.max(...p.provincialBreakdown.map(r => r.count))
                        const barWidth = Math.round((row.count / maxCount) * 100)
                        return (
                          <tr key={i}>
                            <td style={provLabel}>{row.province}</td>
                            <td style={provBarCell}>
                              <div style={{ ...provBar, width: `${barWidth}%` }} />
                            </td>
                            <td style={provCount}>{row.count}</td>
                          </tr>
                        )
                      })}
                    </table>
                  </td>
                </tr>
              </table>
            </Section>
          )}

          {/* This month's pattern — interpretive layer (indigo card) */}
          <Section style={outer}>
            <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={{ ...card, backgroundColor: '#eef2ff' }}>
              <tr>
                <td style={cardPad}>
                  <Eyebrow color="#4338ca">THIS MONTH&rsquo;S PATTERN</Eyebrow>
                  <Text style={{ ...cardText, color: '#3730a3', marginBottom: 0 }}>{p.patternText}</Text>
                </td>
              </tr>
            </table>
          </Section>

          {/* Rule change — government policy that changes what an offer can be (sky card) */}
          {p.ruleChange && p.ruleChange.paragraphs.length > 0 && (
            <Section style={outer}>
              <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={{ ...card, backgroundColor: '#f0f9ff' }}>
                <tr>
                  <td style={cardPad}>
                    <Eyebrow color="#0369a1">{p.ruleChange.eyebrow}</Eyebrow>
                    <Text style={{ ...cardText, fontSize: '18px', lineHeight: '25px', fontWeight: 700, color: '#0c4a6e' }}>
                      {p.ruleChange.title}
                    </Text>
                    {p.ruleChange.paragraphs.map((para, i) => (
                      <Text key={i} style={{ ...cardText, color: '#075985' }}>{para}</Text>
                    ))}
                    {p.ruleChange.cityGroups && p.ruleChange.cityGroups.length > 0 && (
                      <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={{ margin: '4px 0 14px' }}>
                        {p.ruleChange.cityGroups.flatMap((g) => [
                          <tr key={g.province}>
                            <td style={cityProvince}>{g.province}</td>
                          </tr>,
                          <tr key={`${g.province}-cities`}>
                            <td style={cityList}>{g.cities.join(' · ')}</td>
                          </tr>,
                        ])}
                      </table>
                    )}
                    <Link href={withUtm(p.ruleChange.linkUrl, 'rule_change', campaign)} style={{ ...inlineLink, color: '#0369a1' }}>
                      {p.ruleChange.linkLabel} &rsaquo;
                    </Link>
                  </td>
                </tr>
              </table>
            </Section>
          )}

          {/* Opportunity — a full card in a month with a new approvals quarter, else the evergreen line */}
          {p.dataUpdate && p.dataUpdate.paragraphs.length > 0 ? (
            <Section style={outer}>
              <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={{ ...card, backgroundColor: '#f0fdfa' }}>
                <tr>
                  <td style={cardPad}>
                    <Eyebrow color="#0f766e">{p.dataUpdate.eyebrow}</Eyebrow>
                    <Text style={{ ...cardText, fontSize: '18px', lineHeight: '25px', fontWeight: 700, color: '#134e4a' }}>
                      {p.dataUpdate.title}
                    </Text>
                    {p.dataUpdate.paragraphs.map((para, i) => (
                      <Text key={i} style={{ ...cardText, color: '#115e59' }}>{para}</Text>
                    ))}
                    <Link href={withUtm(p.dataUpdate.linkUrl, 'data_update', campaign)} style={{ ...inlineLink, color: '#0f766e' }}>
                      {p.dataUpdate.linkLabel} &rsaquo;
                    </Link>
                  </td>
                </tr>
              </table>
            </Section>
          ) : (
          <Section style={hero}>
            <Eyebrow color="#15803d">LOOKING FOR LEGITIMATE WORK?</Eyebrow>
            <Text style={{ ...cardText, marginBottom: '4px' }}>
              Over <strong>{p.positiveCount} Canadian employers</strong> have been approved for LMIAs
              to hire foreign workers legally since January 2025. Search by job type or province at{' '}
              <Link href={siteHref} style={inlineLink}>lmiacheck.ca</Link>.
            </Text>
            <Text style={muted}>Latest government data: {p.positiveQuarter}.</Text>
          </Section>
          )}

          {/* Rights */}
          <Section style={hero}>
            <Eyebrow>YOUR RIGHTS</Eyebrow>
            <Heading style={h2}>You&rsquo;re allowed to use them</Heading>
            <Bullet>Your employer has no legal right to hold your passport, work permit, or ID.</Bullet>
            <Bullet>
              You cannot be punished, fired, or lose your status for reporting unfair or unsafe
              treatment. Reports are confidential.
            </Bullet>
            <Bullet>
              Being mistreated? You can apply for an open work permit for vulnerable workers and leave
              that employer right away.
            </Bullet>
          </Section>

          {/* Help — green card */}
          <Section style={outer}>
            <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={{ ...card, backgroundColor: '#f0fdf4' }}>
              <tr>
                <td style={cardPad}>
                  <Eyebrow color="#15803d">WHERE TO GET HELP</Eyebrow>
                  <Text style={helpItem}>
                    <strong>{p.helpOrgName}</strong> — worker-led, free, confidential
                    <br />
                    <Link href={p.helpOrgUrl} style={greenLink}>{p.helpOrgUrl.replace(/^https?:\/\//, '')}</Link>
                  </Text>
                  <Text style={helpItem}>
                    Service Canada confidential tip line
                    <br />
                    <Link href="tel:18666029448" style={greenLink}>1-866-602-9448</Link>
                  </Text>
                  <Text style={{ ...helpItem, marginBottom: 0 }}>
                    Human Trafficking Hotline
                    <br />
                    <Link href="tel:18339001010" style={greenLink}>1-833-900-1010</Link>
                  </Text>
                </td>
              </tr>
            </table>
          </Section>

          {/* Primary CTA */}
          <Section style={{ textAlign: 'center', padding: '12px 24px 28px' }}>
            <Button href={siteHref} style={buttonPrimary}>
              Check any employer — free
            </Button>
          </Section>

          <div style={hairline} />

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerText}>
              You&rsquo;re receiving this because you signed up at lmiacheck.ca for the monthly
              enforcement report. Data is from the public Government of Canada non-compliant employer
              list.
            </Text>
            <Text style={footerText}>
              Know someone job-hunting in Canada? Forward this — it could save them thousands.
            </Text>
            <Text style={footerText}>
              LMIA Check &nbsp;·&nbsp; <Link href={p.unsubscribeUrl} style={footerLink}>Unsubscribe anytime</Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <table width="100%" cellPadding={0} cellSpacing={0} role="presentation">
      <tr>
        <td style={{ width: '22px', verticalAlign: 'top' }}>
          <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#1d4ed8', marginTop: '9px' }} />
        </td>
        <td>
          <Text style={{ ...cardText, margin: '0 0 12px' }}>{children}</Text>
        </td>
      </tr>
    </table>
  )
}

/* ---------- styles ---------- */
const body: React.CSSProperties = {
  backgroundColor: '#ececed',
  fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  margin: 0,
  padding: '24px 0',
}
const container: React.CSSProperties = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  maxWidth: '600px',
  width: '100%',
  borderRadius: '18px',
  overflow: 'hidden',
}
const header: React.CSSProperties = { padding: '22px 32px 16px' }
const wordmark: React.CSSProperties = { fontSize: '18px', fontWeight: 700, color: '#111827', letterSpacing: '-0.01em', margin: 0 }
const headerLink: React.CSSProperties = { fontSize: '14px', color: '#6b7280', textDecoration: 'none' }
const hairline: React.CSSProperties = { borderTop: '1px solid #ececec', margin: '0 32px' }
const hero: React.CSSProperties = { padding: '20px 32px 8px' }
const eyebrow: React.CSSProperties = { fontSize: '11px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', margin: '0 0 8px' }
const h1: React.CSSProperties = { fontSize: '30px', lineHeight: '34px', fontWeight: 700, color: '#111827', letterSpacing: '-0.02em', margin: '0 0 12px' }
const h2: React.CSSProperties = { fontSize: '21px', lineHeight: '26px', fontWeight: 700, color: '#111827', letterSpacing: '-0.02em', margin: '0 0 10px' }
const lead: React.CSSProperties = { fontSize: '16px', lineHeight: '25px', color: '#4b5563', margin: '0 0 8px' }
const outer: React.CSSProperties = { padding: '10px 24px' }
const card: React.CSSProperties = {
  borderRadius: '16px',
  width: '100%',
  boxShadow: '0 1px 2px 0 rgba(15,23,42,0.04), 0 8px 24px -8px rgba(15,23,42,0.08)',
}
const cardPad: React.CSSProperties = { padding: '22px 24px' }
const cardText: React.CSSProperties = { fontSize: '16px', lineHeight: '25px', color: '#374151', margin: '0 0 12px' }
const muted: React.CSSProperties = { fontSize: '13px', color: '#9ca3af', fontStyle: 'italic', margin: '0 0 4px' }
const inlineLink: React.CSSProperties = { color: '#1d4ed8', textDecoration: 'underline', fontWeight: 600 }
const rowName: React.CSSProperties = { fontSize: '16px', color: '#111827', padding: '10px 0', borderBottom: '1px solid #f3f4f6', verticalAlign: 'top' }
const rowNote: React.CSSProperties = { fontSize: '13px', color: '#9ca3af', fontWeight: 400 }
const rowPenalty: React.CSSProperties = { fontSize: '16px', fontWeight: 700, color: '#111827', textAlign: 'right', whiteSpace: 'nowrap', padding: '10px 0', borderBottom: '1px solid #f3f4f6', verticalAlign: 'top' }
const helpItem: React.CSSProperties = { fontSize: '15px', lineHeight: '22px', color: '#166534', margin: '0 0 14px' }
// Signature report card (mirrors homepage)
const reportCard: React.CSSProperties = {
  width: '100%',
  backgroundColor: '#ffffff',
  borderRadius: '16px',
  border: '1px solid #eef0f2',
  overflow: 'hidden',
  boxShadow: '0 1px 2px 0 rgba(15,23,42,0.04), 0 8px 24px -8px rgba(15,23,42,0.08)',
}
const reportHeader: React.CSSProperties = { backgroundColor: '#dc2626', padding: '16px 22px' }
const reportHeaderEyebrow: React.CSSProperties = { fontSize: '11px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#fecaca', margin: '0 0 2px' }
const reportHeaderTitle: React.CSSProperties = { fontSize: '20px', fontWeight: 700, color: '#ffffff', letterSpacing: '-0.01em', margin: 0 }
const reportHeaderPill: React.CSSProperties = { fontSize: '13px', fontWeight: 600, color: '#ffffff', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: '8px', padding: '7px 12px', textDecoration: 'none', whiteSpace: 'nowrap' }
const statCell: React.CSSProperties = { width: '33.33%', textAlign: 'center', padding: '14px 8px', borderBottom: '1px solid #f1f1f1' }
const statNum: React.CSSProperties = { fontSize: '24px', fontWeight: 700, color: '#111827', margin: 0, fontVariantNumeric: 'tabular-nums', lineHeight: '28px' }
const statLabel: React.CSSProperties = { fontSize: '11px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9ca3af', margin: '2px 0 0' }
const listEyebrow: React.CSSProperties = { fontSize: '11px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#9ca3af', margin: '0 0 10px' }
const amberDot: React.CSSProperties = { width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#fbbf24', marginTop: '9px' }
const redDot: React.CSSProperties = { width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#f87171', marginTop: '9px' }
const bannedName: React.CSSProperties = { fontSize: '15px', fontWeight: 600, color: '#1f2937', padding: '5px 0', verticalAlign: 'top' }
const bannedPenalty: React.CSSProperties = { fontSize: '15px', fontWeight: 700, color: '#111827', textAlign: 'right', whiteSpace: 'nowrap', padding: '5px 0', verticalAlign: 'top' }
const greenLink: React.CSSProperties = { color: '#15803d', textDecoration: 'underline', fontWeight: 600 }
const buttonPrimary: React.CSSProperties = {
  backgroundColor: '#1d4ed8', borderRadius: '12px', color: '#ffffff', fontSize: '16px', fontWeight: 700, padding: '15px 30px', textDecoration: 'none', display: 'inline-block',
}
const buttonSecondary: React.CSSProperties = {
  backgroundColor: '#ffffff', border: '1.5px solid #d1d5db', borderRadius: '10px', color: '#1d4ed8', fontSize: '15px', fontWeight: 600, padding: '11px 22px', textDecoration: 'none', display: 'inline-block',
}
const provLabel: React.CSSProperties = { fontSize: '13px', fontWeight: 700, color: '#374151', width: '36px', paddingBottom: '8px', verticalAlign: 'middle' }
const provBarCell: React.CSSProperties = { paddingBottom: '8px', verticalAlign: 'middle' }
const provBar: React.CSSProperties = { height: '8px', backgroundColor: '#d1d5db', borderRadius: '4px', minWidth: '8px' }
const provCount: React.CSSProperties = { fontSize: '13px', fontWeight: 600, color: '#6b7280', width: '24px', textAlign: 'right', paddingBottom: '8px', paddingLeft: '10px', verticalAlign: 'middle' }
const cityProvince: React.CSSProperties = { fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#0369a1', paddingTop: '8px' }
const cityList: React.CSSProperties = { fontSize: '15px', lineHeight: '22px', color: '#0c4a6e', paddingBottom: '4px' }
const footer: React.CSSProperties = { padding: '18px 32px 26px' }
const footerText: React.CSSProperties = { fontSize: '12px', lineHeight: '18px', color: '#9ca3af', margin: '0 0 8px' }
const footerLink: React.CSSProperties = { color: '#6b7280', textDecoration: 'underline' }
