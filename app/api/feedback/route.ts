import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const VALID_TYPES = ['missing_employer', 'suggestion', 'consultant_interest']

export async function POST(request: NextRequest) {
  let body: {
    feedback_type?: string
    message?: string
    employer_query?: string
    email?: string | null
  }

  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const { feedback_type, message, employer_query, email } = body

  if (!feedback_type || !VALID_TYPES.includes(feedback_type)) {
    return NextResponse.json({ error: 'Valid feedback type required' }, { status: 400 })
  }

  if (!message || message.trim().length < 10) {
    return NextResponse.json({ error: 'Message must be at least 10 characters' }, { status: 400 })
  }

  if (email && !EMAIL_REGEX.test(email)) {
    return NextResponse.json({ error: 'Invalid email address' }, { status: 400 })
  }

  // Rate limit. The feedback table has no IP column, so we cannot limit per person.
  // Instead: a global flood cap (30/hour across everyone) and, when an email is given,
  // 3 per hour per email. (This used to be "3 per hour" counted across ALL visitors,
  // which locked everyone out after three submissions.)
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { count: totalCount } = await supabaseAdmin
    .from('feedback')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', oneHourAgo)
  if ((totalCount ?? 0) >= 30) {
    return NextResponse.json({ error: 'Too many submissions — please try again later' }, { status: 429 })
  }
  if (email) {
    const { count: emailCount } = await supabaseAdmin
      .from('feedback')
      .select('*', { count: 'exact', head: true })
      .eq('email', email.toLowerCase().trim())
      .gte('created_at', oneHourAgo)
    if ((emailCount ?? 0) >= 3) {
      return NextResponse.json({ error: 'Too many submissions — please try again later' }, { status: 429 })
    }
  }

  const { error } = await supabaseAdmin.from('feedback').insert({
    feedback_type,
    message: message.trim(),
    employer_query: employer_query || null,
    email: email ? email.toLowerCase().trim() : null,
  })

  if (error) {
    console.error('Feedback insert error:', error)
    return NextResponse.json({ error: 'Failed to save feedback' }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
