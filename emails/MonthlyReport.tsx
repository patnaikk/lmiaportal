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
export const SUBJECT = 'November 2026: two 10-year hiring bans, and two employers banned for charging workers to be hired'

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
  // DRAFT 2026-12-04 for the November 2026 issue. Every figure comes from the DB after the 2026-12-03 sync
  // (1,571 feed records; 1,572 live DB rows). November so far: 24 decisions, 5 bans (two 10-year), 19 fines, $579,000.
  // The latest November decision on the feed is dated Nov 23, so late-November decisions are still landing.
  // RE-PULL on send day (target Dec 10-14): November totals, top 5, provinces, October unpaid count, and whether
  // Onoway Petro Canada (ban ended Dec 2) and Les Constructions Gaballero (Dec 14) have changed status.
  monthLabel: 'November 2026',
  newBansCount: 5,
  topProvince: 'BC',
  expiringCount: 2,
  stats: [
    { value: '24', label: 'Employers penalised so far' },
    { value: '5', label: 'New hiring bans' },
    { value: '$579K', label: 'In penalties' },
  ],
  highlights: [
    {
      name: 'Mantra Fine Indian Cuisine',
      penalty: '$115,000',
      note: 'Victoria, BC — banned for ten years, until November 2036; was not actually operating the business, pay or conditions did not match the offer, did not cooperate with inspectors',
      url: 'https://lmiacheck.ca/employer/mantra-fine-indian-cuisine',
    },
    {
      name: 'CIO Intellectual Innovation Corp',
      penalty: '$95,000',
      note: 'Vancouver, BC — banned for five years, until November 2031; charged workers fees for being hired, pay or conditions did not match the offer',
      url: 'https://lmiacheck.ca/employer/cio-intellectual-innovation-corp',
    },
    {
      name: 'Benie Delivery',
      penalty: '$70,000',
      note: 'Fredericton, NB — banned until November 2027; charged workers fees for being hired and did not stop recruiters charging them',
      url: 'https://lmiacheck.ca/employer/benie-delivery',
    },
    {
      name: 'Helios Learning Point Society',
      penalty: '$60,000',
      note: 'North Vancouver, BC — banned for ten years, until November 2036; did not keep the workplace free of abuse',
      url: 'https://lmiacheck.ca/employer/helios-learning-point-society',
    },
    {
      name: 'PK Woodwork & Carpentry Ltd.',
      penalty: '$52,000',
      note: 'Edmonton, AB — fined; was not actually operating the business, pay or conditions did not match the offer, did not meet or give documents to inspectors',
      url: 'https://lmiacheck.ca/employer/pk-woodwork-carpentry-ltd',
    },
  ],
  highlightsLabel: 'NOVEMBER DECISIONS SO FAR · 5 BANNED · 19 FINED',
  highlightsNote:
    'These are the November decisions the government has published so far: 24 employers and $579,000 in penalties. Five were banned from hiring foreign workers. Two of those bans are for ten years, which is rare: the government’s list shows only four other ten-year bans. The other 19 employers were fined. Most fines were small (14 of the 24 were $10,000 or less). The government publishes decisions weeks late, so November’s numbers will grow. The five largest penalties are below. All 24 are on the site.',
  reportUrl: 'https://lmiacheck.ca/reports/2026-11',
  siteUrl: 'https://lmiacheck.ca',
  unsubscribeUrl: 'https://lmiacheck.ca/unsubscribe',
  helpOrgName: 'Migrant Workers Alliance for Change',
  helpOrgUrl: 'https://migrantworkersalliance.org',
  logoUrl: 'https://lmiacheck.ca/email/canada-flag.png',
  patternText:
    'Two of November’s five bans included charging workers money to be hired. CIO Intellectual Innovation Corp in Vancouver was fined $95,000 and banned for five years. Benie Delivery in Fredericton was fined $70,000 and banned for a year, partly because it did not make sure its recruiters weren’t charging workers either. We wrote about this rule in September: an employer cannot charge you for an LMIA or for recruitment, and it is responsible if a recruiter or agency it uses charges you. These two cases show the government enforces that rule with hiring bans, not only fines. If you paid anyone for a Canadian job, keep every receipt and message, even after you start work. They are your evidence if you report it. The most common reason this month was different: 14 of the 24 employers did not hand over documents when inspectors asked for them.',
  previewText:
    'Two employers banned for ten years, two banned for charging workers to be hired, and a correction on last month’s expiring bans.',
  scamTitle: 'A church, school or charity name is not a background check',
  scamParagraphs: [
    'Two of November’s penalties went to employers whose names sound like the last place you would expect trouble. Helios Learning Point Society in North Vancouver was banned for ten years for failing to keep its workplace free of abuse. Freedom Worship Centre in Brampton was fined $30,000 because it was not actually operating the business the worker was hired for. We are not saying either one was a scam. We are saying the name told a worker nothing.',
    'A religious, educational or community name lowers people’s guard, and scammers know it. A worker can also feel they can’t complain about a place of worship or a community group. Check these employers exactly as you would check a trucking company: look them up on our site, confirm the address is a real workplace, ask for a video call from the workplace during working hours, and never pay for the job.',
  ],
  sinceLastIssueParagraphs: [
    'First, a correction. Last month we wrote that Polar Bear Ice Services (Surrey, BC) and Résidence Le Coulongeois (Québec City) could hire again once their bans ended, unless the government’s list changed. It changed. Between November 19 and 26 the government moved both to “Ineligible – unpaid monetary penalty”, so neither can hire foreign workers. Kowalski Accounting and Rock Rover Transport, which we wrote about in September, are still listed as unpaid too.',
    'October’s fines are going the same way. When we wrote to you, six of October’s fined employers were already listed as unpaid. Five more have joined them: Groupe AMS ($198,250, October’s largest penalty), Beaver Creek Vineyard ($85,000), Zaiqa Halal BBQ Restaurant and Sweets ($45,750), Vista Valley Farm ($30,250) and Alleghanys Maple Farms ($15,000). That makes 11 October employers who cannot hire because a fine is unpaid, owing $883,250. Three of the five largest penalties we named are now unpaid.',
    'It works the other way too. LD Trans Line (Brampton, ON, fined $71,000 in January 2025) and Rebel Drywall (Abbotsford, BC, $750 in August) had been listed as unpaid and are now listed as eligible to hire, which suggests the fines were paid. Of the two people (not businesses) whose five-year bans ended in November, one is now listed as eligible and the other as unpaid. An employer’s status can change in either direction, so check again right before you sign or pay anything.',
  ],
  headsUpText:
    'Onoway Petro Canada reached the end of its one-year ban on December 2; that ban included a finding of abuse in the workplace. When we last checked, the government’s list had not updated it. Les Constructions Gaballero reaches the end of a five-year ban on December 14. In January, Arora Technologies in Langley, BC reaches the end of its one-year ban on January 30. As the correction below shows, the end of a ban period does not mean an employer can hire. If a fine is unpaid, the employer stays ineligible. A past ban is a reason for extra care, never reassurance.',
  headsUpHighlights: [
    {
      name: 'Onoway Petro Canada',
      penalty: '$32,500',
      note: 'Onoway, AB — ban period ended 2 December; not yet updated on the list',
      url: 'https://lmiacheck.ca/employer/onoway-petro-canada',
    },
    {
      name: 'Les Constructions Gaballero',
      penalty: '$51,250',
      note: 'Saint-Jean-sur-Richelieu, QC — five-year ban ends 14 December; pay or conditions did not match the offer',
      url: 'https://lmiacheck.ca/employer/les-constructions-gaballero',
    },
    {
      name: 'Arora Technologies',
      penalty: '$25,000',
      note: 'Langley, BC — one-year ban ends 30 January; was not actually operating the business',
      url: 'https://lmiacheck.ca/employer/arora-technologies',
    },
  ],
  // Verified 2026-12-04 against ESDC's 2026-11-06 news release on canada.ca. The /rule-changes entry for it was added
  // 2026-12-04 in lib/policy-changes.ts and must be DEPLOYED (same commit as this template) before sending.
  ruleChange: {
    eyebrow: 'RULE CHANGE · NOVEMBER 6, 2026',
    title: 'Low-wage LMIAs can now last up to two years',
    paragraphs: [
      'On November 6 the government changed the low-wage stream. An LMIA applied for on or after that date can now cover up to two years of work, up from one. The announcement is about the LMIA. It does not say your work permit will last two years, so check the dates on the permit itself.',
      'Early childhood educators and assistants were added to the jobs that can still be approved in cities where unemployment is 6% or higher, alongside farm work, construction, food manufacturing, hospitals, nursing homes and some caregiver jobs. The current list of those cities runs until January 7, and the government is due to publish the next one on January 8. More changes are planned for March 1, 2027 in provinces that choose to take part, including letting some employers fill up to 15% of their workforce through the low-wage stream, up from 10%.',
      'Expect recruiters to advertise “two-year LMIA jobs”. A longer LMIA is still the employer’s cost. Nobody may charge you for it.',
    ],
    linkUrl: 'https://lmiacheck.ca/rule-changes',
    linkLabel: 'See all recent rule changes',
  },
  // No new approvals data since the 2026-Q2 release on Oct 30; Q3 2026 had not been published as of 2026-12-04.
  dataUpdate: null,
  positiveCount: '43,000',
  positiveQuarter: 'January 2025 to June 2026',
  expiringNextMonthCount: 1,
  nextMonthLabel: 'January',
  provincialBreakdownLabel: 'EMPLOYERS PENALISED BY PROVINCE',
  provincialBreakdown: [
    // lib/province.ts resolves all 24 November addresses.
    { province: 'BC', count: 9 },
    { province: 'ON', count: 7 },
    { province: 'AB', count: 3 },
    { province: 'NB', count: 2 },
    { province: 'NS', count: 1 },
    { province: 'SK', count: 1 },
    { province: 'QC', count: 1 },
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
