/**
 * Drag payload for text and link cards.
 *
 * Text cards leave the app through Chromium's HTML5 drag rather than
 * Electron's native `startDrag` (which only exports files). The OS receives
 * the formats set below, so the drop target can decide what it wants:
 *
 *   - `text/plain`    every app, including editors and terminals
 *   - `text/uri-list` browsers, address bars and URL-aware apps
 *   - `text/html`     rich-text editors and apps that preserve links
 *
 * Keeping this pure makes the exact bytes testable without a DOM.
 */
import type { ItemData } from '../../shared/types'

export interface TextDragPayload {
  plain: string
  uri?: string
  html?: string
}

type TextData = Extract<ItemData, { kind: 'text' }>

/** Escape text for the small HTML fragment a copied link carries as a drag. */
export function escapeHtmlText(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&': return '&amp;'
      case '<': return '&lt;'
      case '>': return '&gt;'
      case '"': return '&quot;'
      default: return '&#39;'
    }
  })
}

/** The anchor a copied link drags as when the clipboard gave us no HTML. */
export function linkHtml(url: string, title?: string): string {
  const label = (title || url).trim()
  return `<a href="${escapeHtmlText(url)}">${escapeHtmlText(label)}</a>`
}

/**
 * Build the formats for one text card.
 *
 * `fullText` and `fullHtml` are the untruncated payload when the list DTO only
 * kept a preview or omitted the HTML; callers pass them once the async fetch
 * lands. A URL gets the URI and an anchor fallback even when the clipboard
 * source supplied no HTML.
 */
export function buildTextDragPayload(
  data: TextData,
  fullText?: string | null,
  fullHtml?: string | null
): TextDragPayload {
  const plain = fullText ?? data.text
  const isUrl = !!data.isUrl && !data.isColor
  const uri = isUrl ? plain.trim() : undefined
  const richHtml = fullHtml ?? data.html
  const html = richHtml && richHtml.trim()
    ? richHtml
    : uri ? linkHtml(uri, data.linkTitle) : undefined

  return { plain, uri, html }
}
