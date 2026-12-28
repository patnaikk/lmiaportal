export function toSlug(name: string): string {
  return name
    .toLowerCase()
    // é → e, so "Québec" becomes "quebec" rather than "qu-bec"
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function fromSlug(slug: string): string {
  return (
    slug
      .replace(/-+/g, ' ')
      .trim()
      // "tim horton s" → "tim horton's", which the search reads like the original name
      .replace(/([a-z]{2,}) s\b/g, "$1's")
  )
}

// Display-only title casing for de-slugged names (search still uses the raw fromSlug value)
const LOWERCASE_WORDS = new Set(['of', 'and', 'the', 'du', 'de', 'la', 'le'])

export function toDisplayName(slug: string): string {
  return fromSlug(slug)
    .split(' ')
    .map((word, i) =>
      i > 0 && LOWERCASE_WORDS.has(word)
        ? word
        : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(' ')
}
