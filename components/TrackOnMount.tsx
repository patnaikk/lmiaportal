'use client'

import { useEffect, useRef } from 'react'
import { track } from '@/lib/analytics'

type Params = Record<string, string | number | boolean | undefined>

/**
 * Fires one GA4 event when a server-rendered page appears. Pass only
 * non-identifying values (verdict colour, counts, province). Never an employer
 * name, city, wage or anything else a person typed.
 */
export default function TrackOnMount({ event, params }: { event: string; params?: Params }) {
  const key = event + JSON.stringify(params ?? {})
  const firedFor = useRef<string | null>(null)
  useEffect(() => {
    // The ref survives React's dev-mode double effect, so each distinct
    // event+params pair is sent exactly once per mount.
    if (firedFor.current === key) return
    firedFor.current = key
    track(event, params)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return null
}
