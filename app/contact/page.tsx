import Link from 'next/link'
import Footer from '@/components/Footer'
import Navigation from '@/components/Navigation'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Contact — LMIA Check',
  description:
    'How to contact lmiacheck.ca: data corrections, privacy requests, press and partnerships. We cannot give immigration advice or verify a specific job offer.',
  alternates: { canonical: 'https://lmiacheck.ca/contact' },
  robots: { index: true, follow: true },
}

function Card({ title, children, email }: { title: string; children: React.ReactNode; email: string }) {
  return (
    <div className="p-5 bg-white rounded-2xl shadow-sm shadow-gray-200/60">
      <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
      <p className="text-sm text-gray-600 mt-1 leading-relaxed">{children}</p>
      <a
        href={`mailto:${email}`}
        className="inline-block mt-2 text-sm font-semibold text-blue-600 underline hover:text-blue-800"
      >
        {email}
      </a>
    </div>
  )
}

export default function ContactPage() {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Navigation />
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Contact</h1>
        <p className="text-[15px] text-gray-600 leading-relaxed mb-6">
          lmiacheck.ca is an independent tool built on public Government of Canada data. Email is the
          best way to reach us. Please choose the address that fits your message.
        </p>

        <div className="space-y-3">
          <Card title="Corrections and data questions" email="hello@lmiacheck.ca">
            If a record on the site looks wrong or out of date, tell us the exact business name and the
            page it appears on. Our records come from the official ESDC and IRCC lists, so we compare
            your report against the current official list. If you are a listed business, please include
            your legal name and address as they appear on that list.
          </Card>

          <Card title="Privacy requests" email="privacy@lmiacheck.ca">
            Ask to see, correct or delete the information we hold about you, which is generally just an
            alert email address. See our{' '}
            <Link href="/privacy" className="underline text-gray-700 hover:text-gray-900">
              privacy policy
            </Link>
            .
          </Card>

          <Card title="Press, research and partnerships" email="hello@lmiacheck.ca">
            Journalists, researchers, migrant-worker organizations, and immigration professionals who
            use the tool regularly are welcome to get in touch.
          </Card>
        </div>

        <div className="mt-6 p-5 bg-amber-50 rounded-2xl">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-900">What we can&apos;t help with</p>
              <p className="text-sm text-amber-800 mt-1 leading-relaxed">
                We cannot give immigration or legal advice, confirm that a particular job offer or LMIA
                is genuine, or recover money you have paid. If you think you have been scammed, report it
                to the Canadian Anti-Fraud Centre at{' '}
                <a href="tel:18884958501" className="font-semibold underline">1-888-495-8501</a> and to
                ESDC at{' '}
                <a href="tel:18003675693" className="font-semibold underline">1-800-367-5693</a>. For
                advice on your own case, use a licensed immigration consultant (RCIC) or lawyer.
              </p>
              <Link href="/help/i-paid" className="inline-block mt-2 text-sm font-semibold text-amber-900 underline">
                I already paid: what to do →
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
