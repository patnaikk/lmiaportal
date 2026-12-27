import { NextRequest, NextResponse } from 'next/server'
import { render } from '@react-email/render'
import { Resend } from 'resend'
import { supabaseAdmin } from '@/lib/supabase'
import { unsubscribeUrl } from '@/lib/unsubscribe'
import YearInReview, { SUBJECT } from '@/emails/YearInReview'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://lmiacheck.ca'
const FROM = process.env.NEWSLETTER_FROM || process.env.SYNC_EMAIL_FROM || 'LMIA Check <reports@lmiacheck.ca>'


/**
 * Send the monthly newsletter. Protected by ADMIN_PASSWORD.
 * Body:
 *   { password, dryRun?: true }                       -> renders + counts recipients, sends nothing
 *   { password, testEmail: "x@y.com" }                -> sends ONLY to that address
 *   { password, confirmRealSend: "SEND-TO-ALL" }      -> sends to all active subscribers
 *
 * SAFETY: the broadcast-to-all path is BLOCKED unless confirmRealSend === "SEND-TO-ALL".
 * This prevents an accidental send to real subscribers during testing.
 *
 * The current issue is the 2026 year in review (emails/YearInReview.tsx).
 * Regular months use emails/MonthlyReport.tsx.
 */
export async function POST(request: NextRequest) {
  let body: { password?: string; dryRun?: boolean; testEmail?: string; confirmRealSend?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
  }

  if (!process.env.ADMIN_PASSWORD || body.password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Resolve recipient list
  let recipients: string[]
  if (body.testEmail) {
    recipients = [body.testEmail.toLowerCase().trim()]
  } else {
    // SAFETY GUARD: broadcasting to real subscribers requires explicit confirmation.
    // A dry-run is allowed (sends nothing); an actual broadcast is not, unless confirmed.
    if (!body.dryRun && body.confirmRealSend !== 'SEND-TO-ALL') {
      return NextResponse.json(
        {
          error: 'Broadcast blocked. To send to ALL subscribers, include "confirmRealSend":"SEND-TO-ALL". For testing, use "testEmail" or "dryRun".',
        },
        { status: 403 }
      )
    }
    const { data, error } = await supabaseAdmin
      .from('monthly_subscribers')
      .select('email')
      .is('unsubscribed_at', null)
    if (error) {
      return NextResponse.json({ error: 'Failed to load subscribers' }, { status: 500 })
    }
    recipients = (data ?? []).map((r) => r.email)
  }

  if (recipients.length === 0) {
    return NextResponse.json({ sent: 0, message: 'No active subscribers' })
  }

  if (body.dryRun) {
    const sampleHtml = await render(
      <YearInReview unsubscribeUrl={unsubscribeUrl(SITE_URL, recipients[0])} />
    )
    return NextResponse.json({
      dryRun: true,
      recipientCount: recipients.length,
      recipients,
      subject: SUBJECT,
      from: FROM,
      htmlBytes: sampleHtml.length,
    })
  }

  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: 'RESEND_API_KEY not set — add it to .env.local before a real send' }, { status: 500 })
  }

  const resend = new Resend(process.env.RESEND_API_KEY)
  // One at a time: Resend rate-limits parallel sends, and it reports a rejected
  // email in `error` without throwing, so both must be handled to count honestly.
  const failedRecipients: { email: string; error: string }[] = []
  for (const email of recipients) {
    try {
      const html = await render(<YearInReview unsubscribeUrl={unsubscribeUrl(SITE_URL, email)} />)
      const { error } = await resend.emails.send({
        from: FROM,
        to: email,
        subject: SUBJECT,
        html,
        headers: {
          'List-Unsubscribe': `<${unsubscribeUrl(SITE_URL, email)}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      })
      if (error) failedRecipients.push({ email, error: error.message })
    } catch (e) {
      failedRecipients.push({ email, error: e instanceof Error ? e.message : String(e) })
    }
    await new Promise((resolve) => setTimeout(resolve, 600))
  }

  const failed = failedRecipients.length

  return NextResponse.json({ sent: recipients.length - failed, failed, total: recipients.length, failedRecipients })
}
