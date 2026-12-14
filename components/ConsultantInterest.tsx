'use client'

import { useState } from 'react'
import { track } from '@/lib/analytics'

/**
 * Passive demand check for a paid consultant/agency product: a short note plus
 * an email, saved to the existing feedback table as 'consultant_interest'.
 */
export default function ConsultantInterest() {
  const [email, setEmail] = useState('')
  const [need, setNeed] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (status === 'loading') return
    setStatus('loading')
    setErrorMsg('')
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feedback_type: 'consultant_interest',
          message: need.trim() || 'Interested in monitoring employers for my clients (no details given).',
          email: email.trim(),
        }),
      })
      const data = await res.json()
      if (data.success) {
        setStatus('success')
        track('consultant_interest_submit')
      } else {
        setStatus('error')
        setErrorMsg(data.error || 'Something went wrong. Please try again.')
      }
    } catch {
      setStatus('error')
      setErrorMsg('Network error. Please try again.')
    }
  }

  return (
    <div className="p-5 bg-indigo-50 rounded-2xl">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center flex-shrink-0">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4F46E5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-indigo-900">Consultant or agency? Get alerts for your clients&rsquo; employers</p>
          <p className="text-xs text-indigo-700 mt-1">
            We are considering a monitoring service that watches a list of employers and emails you when one&rsquo;s status changes.
            Tell us if that would be useful and we&rsquo;ll contact you before launch. No spam.
          </p>

          {status === 'success' ? (
            <p className="text-sm font-medium text-green-700 mt-3">Thanks, we&rsquo;ll be in touch.</p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-3 space-y-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@yourfirm.ca"
                aria-label="Email address"
                className="w-full px-3 py-2 text-sm bg-white border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
              <input
                type="text"
                value={need}
                onChange={(e) => setNeed(e.target.value)}
                maxLength={300}
                placeholder="Optional: how many employers do you track?"
                aria-label="How many employers do you track (optional)"
                className="w-full px-3 py-2 text-sm bg-white border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="px-4 py-2 bg-gray-900 text-white text-sm font-semibold rounded-lg hover:bg-gray-700 disabled:opacity-60 transition-colors"
              >
                {status === 'loading' ? 'Sending…' : 'Tell me when it launches'}
              </button>
              {status === 'error' && <p className="text-xs text-red-600">{errorMsg}</p>}
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
