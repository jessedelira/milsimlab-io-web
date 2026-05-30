import DOMPurify from 'dompurify'
import { marked } from 'marked'

marked.setOptions({ gfm: true, breaks: true })

/**
 * Render operation-guide markdown to sanitized HTML. Shared by the editor
 * preview and the public read-only share page so output is identical.
 * Returns a friendly placeholder for empty input.
 */
export function renderGuideHtml(markdown: string): string {
  if (markdown.trim() === '') {
    return '<p class="text-steel-400 italic">Nothing to preview yet.</p>'
  }
  const raw = marked.parse(markdown, { async: false }) as string
  return DOMPurify.sanitize(raw)
}
