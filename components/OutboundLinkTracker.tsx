'use client'

import { useEffect } from 'react'
import { track } from '@/lib/analytics'

/**
 * Counts clicks on links to our sister site (buildcreditcanada.ca) as a GA4
 * 'bcc_click' event, with the campaign tag already on the link (which page it was
 * clicked on) and the destination page. One listener covers every link on the
 * site, so new links are tracked automatically.
 */
export default function OutboundLinkTracker() {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a) return
      let url: URL
      try {
        url = new URL(a.href, window.location.href)
      } catch {
        return
      }
      if (url.hostname !== 'buildcreditcanada.ca' && url.hostname !== 'www.buildcreditcanada.ca') return
      track('bcc_click', {
        campaign: url.searchParams.get('utm_campaign') || 'untagged',
        destination: url.pathname || '/',
        from_page: window.location.pathname,
      })
    }
    // Capture phase + passive: runs before navigation, never blocks the click.
    document.addEventListener('click', onClick, { capture: true, passive: true })
    return () => document.removeEventListener('click', onClick, { capture: true })
  }, [])
  return null
}
