'use client'
import { useLayoutEffect } from 'react'

export default function ScrollToTop({ query }: { query: string }) {
  useLayoutEffect(() => {
    // A link to a section (/banned#latest-changes) should land on it.
    if (window.location.hash) return
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  }, [query])
  return null
}
