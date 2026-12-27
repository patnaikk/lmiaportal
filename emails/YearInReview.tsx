import { Body, Button, Container, Head, Heading, Html, Img, Link, Preview, Section, Text } from '@react-email/components'
import * as React from 'react'

/**
 * Special year-end issue (2026). A one-off, so the copy is written inline.
 *
 * Every figure comes from ESDC's public feed (non_compliant.json) as downloaded
 * on 2026-12-26: 1,613 records, latest decision dated 2026-12-11. ESDC publishes
 * decisions weeks late, so December 2026 (and the 2026 totals) will still grow.
 * Rule changes are the entries in lib/policy-changes.ts.
 */
export const SUBJECT = 'Your 2026 year in review, and our wishes for your 2027'

const SITE = 'https://lmiacheck.ca'
const utm = (path: string, content: string) =>
  `${SITE}${path}?utm_source=newsletter&utm_medium=email&utm_campaign=year_in_review_2026&utm_content=${content}`

const TOP_PENALTIES = [
  { name: 'Kanwar Walia Farms', penalty: '$435,000', note: 'Surrey, BC · listed as unpaid', slug: 'kanwar-walia-farms' },
  { name: 'San Industries Ltd.', penalty: '$429,000', note: 'Vancouver, BC · two-year ban', slug: 'san-industries-ltd' },
  { name: 'Blue House Organics Inc.', penalty: '$387,500', note: 'Vancouver, BC · two-year ban', slug: 'blue-house-organics-inc' },
  { name: 'Sanchez Drywall and Taper Ltd.', penalty: '$290,000', note: 'Edmonton, AB · five-year ban, December', slug: 'sanchez-drywall-and-taper-ltd' },
  { name: '1366043 BC Ltd.', penalty: '$268,000', note: 'Mission, BC · listed as unpaid', slug: '1366043-bc-ltd' },
]

const RULES: [string, string][] = [
  ['January', 'Canada lowered its 2026 target for the Temporary Foreign Worker Program to 60,000 workers, down from 82,000 for 2025. Fewer places means more people selling fake ones.'],
  ['April', 'Low-wage jobs must now be advertised for 8 weeks, not 4, before an employer can apply.'],
  ['July', 'The high-wage line went up in every province, so many jobs became “low-wage”, with stricter rules.'],
  ['September', 'A staffing or recruitment agency cannot be the employer on an LMIA. Your employer must be the business you really work for.'],
  ['October', '30 cities, including Toronto, Vancouver, Calgary, Edmonton and Montréal, are closed to most new low-wage LMIA applications until January 7.'],
  ['November', 'A low-wage LMIA can now cover up to two years. That does not promise a two-year work permit.'],
]

const LESSONS: [string, string][] = [
  ['Never pay for a job.', 'Your employer cannot charge you for an LMIA or for recruitment, and must make sure its recruiters don’t either.'],
  ['A real company is not always a real job.', 'Ask where you will work, what you will do, and ask to see the workplace on a video call.'],
  ['A good name proves nothing.', 'A church, school or charity name gets the same checks as a trucking company.'],
  ['“Not on the list” does not mean safe.', 'The list only shows employers who were caught.'],
  ['Check again before you sign.', 'An employer’s status can change in either direction, sometimes within a week.'],
]

const CHECKLIST = [
  'I searched the employer on lmiacheck.ca, using both the business name and the legal name.',
  'The employer named in my offer is the business I will actually work for.',
  'My job offer states the pay, hours, duties and work address.',
  'If it is a low-wage job, I checked whether the city is closed to new applications.',
  'Nobody has asked me to pay for the job or the LMIA.',
  'If I am using a consultant, I checked that they are licensed with the College of Immigration and Citizenship Consultants.',
  'I kept copies of every message, receipt and document.',
]

export default function YearInReview({
  unsubscribeUrl = `${SITE}/unsubscribe`,
  logoUrl = `${SITE}/email/canada-flag.png`,
}: {
  unsubscribeUrl?: string
  logoUrl?: string
}) {
  return (
    <Html lang="en">
      <Head />
      <Preview>Thank you for 2026. What we learned, what changed, and a checklist to carry into the new year.</Preview>
      <Body style={body}>
        <Container style={container}>
          <Section style={plain}>
            <table cellPadding={0} cellSpacing={0} role="presentation">
              <tr>
                <td style={{ paddingRight: 8 }}>
                  <Img src={logoUrl} width="30" height="15" alt="Canada" style={{ display: 'block', borderRadius: 2 }} />
                </td>
                <td>
                  <Text style={{ fontSize: 18, fontWeight: 700, color: '#111827', margin: 0 }}>LMIA Check</Text>
                </td>
              </tr>
            </table>
          </Section>

          <Card tint="#fef2f2">
            <Eyebrow color="#b91c1c">2026 YEAR IN REVIEW</Eyebrow>
            <Heading style={h1}>Merry Christmas and Happy New Year</Heading>
            <Text style={text}>
              We hope you had a warm and peaceful Christmas, wherever you are and whoever you spent it
              with. Many of you are far from home this season, working hard for people you love. We see
              that, and we are glad you are here.
            </Text>
            <Text style={{ ...text, marginBottom: 0 }}>
              Thank you for trusting us in 2026. This last issue of the year looks back at what
              happened, what changed, and what to carry into 2027.
            </Text>
          </Card>

          <Section style={plain}>
            <Eyebrow>THE YEAR IN NUMBERS</Eyebrow>
            <Heading style={h2}>Canada caught more in 2026</Heading>
          </Section>
          <Section style={{ padding: '0 24px' }}>
            <table width="100%" cellPadding={0} cellSpacing={8} role="presentation">
              <tr>
                <Stat value="394" label="Employers penalised" was="262 in 2025" />
                <Stat value="$14M" label="In penalties" was="$7.7M in 2025" />
                <Stat value="43" label="Hiring bans" was="32 in 2025" />
              </tr>
            </table>
            <Text style={small}>
              Government of Canada list as of December 26, 2026. The newest decision on it is dated
              December 11, so the final 2026 numbers will be higher.
            </Text>
          </Section>

          <Card tint="#eef2ff">
            <Eyebrow color="#4338ca">THE STORY OF THE YEAR</Eyebrow>
            <Heading style={{ ...h2, color: '#312e81' }}>The business wasn&rsquo;t doing the work</Heading>
            <Text style={{ ...text, color: '#3730a3' }}>
              <strong>154 of the 394 employers</strong> were penalised, among other things, for not
              actively operating the business the worker was hired for. In 2025 it was 56 of 262. These
              154 account for $8.9 million of this year&rsquo;s penalties.
            </Text>
            <Text style={{ ...text, color: '#3730a3', marginBottom: 0 }}>
              For a worker, this can mean arriving to find no real job. An approved LMIA is not enough.
              Ask to see the workplace.
            </Text>
          </Card>

          <Card tint="#fffbeb">
            <Eyebrow color="#b45309">A FINE IS NOT ALWAYS A BAN</Eyebrow>
            <Text style={{ ...text, color: '#78350f' }}>
              <strong>214 of this year&rsquo;s penalised employers are still listed as eligible to hire.</strong>{' '}
              Read an employer&rsquo;s record, not only whether it is banned.
            </Text>
            <Text style={{ ...text, color: '#78350f', marginBottom: 0 }}>
              Another 138 are blocked because a penalty is unpaid: $7.2 million in total.
            </Text>
          </Card>

          <Section style={plain}>
            <Eyebrow>THE FIVE LARGEST PENALTIES OF 2026</Eyebrow>
            <table width="100%" cellPadding={0} cellSpacing={0} role="presentation">
              {TOP_PENALTIES.map((e) => (
                <tr key={e.slug}>
                  <td style={rowName}>
                    <Link href={utm(`/employer/${e.slug}`, 'top5')} style={{ color: '#111827', textDecoration: 'underline', fontWeight: 600 }}>
                      {e.name}
                    </Link>
                    <br />
                    <span style={{ fontSize: 13, color: '#6b7280' }}>{e.note}</span>
                  </td>
                  <td style={rowAmount}>{e.penalty}</td>
                </tr>
              ))}
            </table>
          </Section>

          <Card tint="#f0f9ff">
            <Eyebrow color="#0369a1">RULES THAT CHANGED IN 2026</Eyebrow>
            {RULES.map(([month, rule]) => (
              <Text key={month} style={{ ...text, color: '#0c4a6e' }}>
                <strong>{month}.</strong> {rule}
              </Text>
            ))}
            <Link href={utm('/rule-changes', 'rules')} style={{ ...link, color: '#0369a1' }}>Read the details and official sources &rsaquo;</Link>
          </Card>

          <Section style={plain}>
            <Eyebrow>FIVE LESSONS FROM 2026</Eyebrow>
            <table width="100%" cellPadding={0} cellSpacing={0} role="presentation">
              {LESSONS.map(([title, detail], i) => (
                <tr key={title}>
                  <td style={{ width: 48, verticalAlign: 'top' }}>
                    <div style={badge}>{i + 1}</div>
                  </td>
                  <td>
                    <Text style={text}>
                      <strong>{title}</strong> {detail}
                    </Text>
                  </td>
                </tr>
              ))}
            </table>
          </Section>

          <Card tint="#f0fdfa">
            <Eyebrow color="#0f766e">SAVE THIS · OR SEND IT TO A FRIEND</Eyebrow>
            <Heading style={{ ...h2, color: '#134e4a' }}>Your 2027 checklist before you say yes</Heading>
            {CHECKLIST.map((item) => (
              <table key={item} width="100%" cellPadding={0} cellSpacing={0} role="presentation">
                <tr>
                  <td style={{ width: 28, verticalAlign: 'top' }}>
                    <div style={{ width: 14, height: 14, borderRadius: 4, border: '2px solid #0f766e', marginTop: 4 }} />
                  </td>
                  <td>
                    <Text style={{ ...text, color: '#115e59' }}>{item}</Text>
                  </td>
                </tr>
              </table>
            ))}
          </Card>

          <Section style={plain}>
            <Eyebrow>COMING IN 2027</Eyebrow>
            <Text style={text}>
              <strong>January 8:</strong> the government is due to publish a new list of cities closed
              to low-wage applications.
              <br />
              <strong>January 30 and February 4:</strong> bans are due to end for Arora Technologies
              (Langley, BC) and Kings Club Bar and Lounge (Saint John, NB). The end of a ban does not
              always mean an employer can hire, and a past ban is a reason for extra care.
              <br />
              <strong>March 1:</strong> more low-wage changes are planned in provinces that choose to
              take part.
            </Text>
            <Eyebrow>NEW TOOLS THIS YEAR</Eyebrow>
            <Text style={{ ...text, marginBottom: 0 }}>
              You can now ask for an email when an employer&rsquo;s status changes. Search the employer
              on our site and sign up on the results page.
            </Text>
          </Section>

          <Card tint="#faf5ff">
            <Eyebrow color="#7e22ce">FOR THE YEAR AHEAD</Eyebrow>
            <Heading style={{ ...h2, color: '#581c87' }}>You are worth an honest job</Heading>
            <Text style={{ ...text, color: '#6b21a8' }}>
              It takes courage to leave what you know and build a life somewhere new. If this year was
              hard, if a job fell through, if someone took your money or your trust, that was not the
              end of your story. Asking questions is not being difficult. Walking away from a bad offer
              is not failure. It is wisdom.
            </Text>
            <Text style={{ ...text, color: '#6b21a8' }}>
              May 2027 bring you work that pays what was promised, people who treat you with respect,
              good health, and more time with those you love. Keep going. Take the next step with your
              eyes open, and know that you do not have to take it alone.
            </Text>
            <Text style={{ ...text, color: '#581c87', fontWeight: 700, marginBottom: 0 }}>
              With warm wishes,
              <br />
              The LMIA Check team
            </Text>
          </Card>

          <Card tint="#f0fdf4">
            <Eyebrow color="#15803d">IF YOU NEED HELP, NOW OR ANY TIME</Eyebrow>
            <Text style={help}>
              Your employer cannot keep your passport or work permit. If you are being abused, you can
              apply for an open work permit for vulnerable workers.
            </Text>
            <Text style={help}>
              <strong>Migrant Workers Alliance for Change</strong>
              <br />
              <Link href="https://migrantworkersalliance.org" style={greenLink}>migrantworkersalliance.org</Link>
            </Text>
            <Text style={help}>
              Service Canada confidential tip line
              <br />
              <Link href="tel:18666029448" style={greenLink}>1-866-602-9448</Link>
            </Text>
            <Text style={{ ...help, marginBottom: 0 }}>
              Human Trafficking Hotline
              <br />
              <Link href="tel:18339001010" style={greenLink}>1-833-900-1010</Link>
            </Text>
          </Card>

          <Section style={{ textAlign: 'center', padding: '14px 24px 8px' }}>
            <Button href={utm('/', 'cta')} style={button}>Check any employer, free</Button>
            <Text style={{ ...text, marginTop: 16 }}>
              The best gift you can give a friend who is job-hunting: forward them this email.
            </Text>
          </Section>

          <Section style={plain}>
            <Text style={small}>
              You&rsquo;re receiving this because you signed up at lmiacheck.ca for our monthly
              enforcement report. This is general information, not legal or immigration advice.
            </Text>
            <Text style={small}>
              LMIA Check · <Link href={unsubscribeUrl} style={{ color: '#6b7280', textDecoration: 'underline' }}>Unsubscribe anytime</Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

function Eyebrow({ children, color = '#6b7280' }: { children: React.ReactNode; color?: string }) {
  return <Text style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', margin: '0 0 8px', color }}>{children}</Text>
}

function Card({ tint, children }: { tint: string; children: React.ReactNode }) {
  return (
    <Section style={{ padding: '10px 24px' }}>
      <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={{ backgroundColor: tint, borderRadius: 16 }}>
        <tr>
          <td style={{ padding: '22px 24px' }}>{children}</td>
        </tr>
      </table>
    </Section>
  )
}

function Stat({ value, label, was }: { value: string; label: string; was: string }) {
  return (
    <td style={{ width: '33%', backgroundColor: '#f9fafb', borderRadius: 14, textAlign: 'center', verticalAlign: 'top', padding: '14px 4px' }}>
      <Text style={{ fontSize: 24, lineHeight: '28px', fontWeight: 700, color: '#111827', margin: 0 }}>{value}</Text>
      <Text style={{ fontSize: 12, lineHeight: '16px', fontWeight: 600, color: '#374151', margin: '4px 0 0' }}>{label}</Text>
      <Text style={{ fontSize: 12, lineHeight: '16px', color: '#9ca3af', margin: '2px 0 0' }}>{was}</Text>
    </td>
  )
}

const body: React.CSSProperties = {
  backgroundColor: '#ececed',
  fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  margin: 0,
  padding: '24px 0',
}
const container: React.CSSProperties = { backgroundColor: '#ffffff', margin: '0 auto', maxWidth: 600, width: '100%', borderRadius: 18, overflow: 'hidden' }
const plain: React.CSSProperties = { padding: '18px 32px 8px' }
const h1: React.CSSProperties = { fontSize: 28, lineHeight: '34px', fontWeight: 700, color: '#111827', letterSpacing: '-0.02em', margin: '0 0 14px' }
const h2: React.CSSProperties = { fontSize: 21, lineHeight: '27px', fontWeight: 700, color: '#111827', letterSpacing: '-0.02em', margin: '0 0 10px' }
const text: React.CSSProperties = { fontSize: 16, lineHeight: '25px', color: '#374151', margin: '0 0 12px' }
const small: React.CSSProperties = { fontSize: 12, lineHeight: '18px', color: '#9ca3af', margin: '6px 8px 8px 0' }
const link: React.CSSProperties = { fontSize: 15, textDecoration: 'underline', fontWeight: 600 }
const rowName: React.CSSProperties = { fontSize: 15, lineHeight: '21px', padding: '9px 0', borderBottom: '1px solid #f3f4f6' }
const rowAmount: React.CSSProperties = { fontSize: 15, fontWeight: 700, color: '#111827', textAlign: 'right', whiteSpace: 'nowrap', verticalAlign: 'top', padding: '9px 0', borderBottom: '1px solid #f3f4f6' }
const badge: React.CSSProperties = { width: 34, height: 34, lineHeight: '34px', borderRadius: 11, backgroundColor: '#e0e7ff', color: '#4338ca', fontWeight: 700, textAlign: 'center' }
const help: React.CSSProperties = { fontSize: 15, lineHeight: '22px', color: '#166534', margin: '0 0 14px' }
const greenLink: React.CSSProperties = { color: '#15803d', textDecoration: 'underline', fontWeight: 600 }
const button: React.CSSProperties = { backgroundColor: '#1d4ed8', borderRadius: 12, color: '#ffffff', fontSize: 16, fontWeight: 700, padding: '15px 30px', textDecoration: 'none', display: 'inline-block' }
