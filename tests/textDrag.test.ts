import { describe, expect, it } from 'vitest'
import { buildTextDragPayload, escapeHtmlText, linkHtml } from '../src/lib/textDrag'
import type { ItemData } from '../shared/types'

type TextData = Extract<ItemData, { kind: 'text' }>

const text = (over: Partial<TextData> = {}): TextData => ({
  kind: 'text',
  text: 'hello world',
  isUrl: false,
  ...over
})

describe('text/link drag payload', () => {
  it('a plain note exports only text/plain — no bogus URI or HTML', () => {
    const payload = buildTextDragPayload(text())
    expect(payload).toEqual({ plain: 'hello world', uri: undefined, html: undefined })
  })

  it('a link exports a URI plus an anchor fallback when the source had no HTML', () => {
    const payload = buildTextDragPayload(text({
      text: 'https://example.com/a?b=1',
      isUrl: true,
      linkTitle: 'Example — page'
    }))
    expect(payload.plain).toBe('https://example.com/a?b=1')
    expect(payload.uri).toBe('https://example.com/a?b=1')
    expect(payload.html).toBe('<a href="https://example.com/a?b=1">Example — page</a>')
  })

  it('preserves rich HTML when the clipboard supplied it', () => {
    const html = '<p><strong>bold</strong> and <a href="https://x.test">a link</a></p>'
    const payload = buildTextDragPayload(text({ text: 'bold and a link', html, isUrl: false }))
    expect(payload.html).toBe(html)
    expect(payload.uri).toBeUndefined()
  })

  it('uses the HTML fetched from main when the list DTO only flagged hasHtml', () => {
    const html = '<p><strong>bold</strong> and <a href="https://x.test">a link</a></p>'
    const payload = buildTextDragPayload(
      text({ text: 'bold and a link', hasHtml: true, isUrl: false }),
      'bold and a link',
      html
    )
    expect(payload.html).toBe(html)
    expect(payload.plain).toBe('bold and a link')
  })

  it('a colour swatch is plain text, never treated as a URL', () => {
    const payload = buildTextDragPayload(text({ text: '#ff8800', isColor: true, isUrl: true }))
    expect(payload).toEqual({ plain: '#ff8800', uri: undefined, html: undefined })
  })

  it('uses the full text when the stored payload only kept a preview', () => {
    const long = 'x'.repeat(10_000)
    const payload = buildTextDragPayload(text({ text: long.slice(0, 300), hasFullPayload: true }), long)
    expect(payload.plain).toBe(long)
  })

  it('falls back to the stored text when the full fetch has not landed', () => {
    const preview = 'x'.repeat(300)
    const payload = buildTextDragPayload(text({ text: preview, hasFullPayload: true }), null)
    expect(payload.plain).toBe(preview)
  })

  it('escapes markup in titles and URLs so the anchor stays well-formed', () => {
    expect(escapeHtmlText(`a & b <c> "d" 'e'`)).toBe('a &amp; b &lt;c&gt; &quot;d&quot; &#39;e&#39;')
    expect(linkHtml('https://x.test/?a=1&b=2', '<tag> & "quoted"'))
      .toBe('<a href="https://x.test/?a=1&amp;b=2">&lt;tag&gt; &amp; &quot;quoted&quot;</a>')
  })
})
