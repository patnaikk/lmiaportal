'use client'

interface Props {
  employer: string
  city?: string
  province?: string
  className: string
  children: React.ReactNode
}

// A button, not a link: crawlers followed the old href on every employer page,
// which built a PDF each time. The address is put together on click, so it is
// not in the page's HTML either.
export default function PdfDownloadButton({ employer, city, province, className, children }: Props) {
  function download() {
    const params = new URLSearchParams({ employer })
    if (city) params.set('city', city)
    if (province) params.set('province', province)
    window.location.assign(`/api/download-result?${params.toString()}`)
  }

  return (
    <button type="button" onClick={download} className={className} aria-label="Download result as PDF">
      {children}
    </button>
  )
}
