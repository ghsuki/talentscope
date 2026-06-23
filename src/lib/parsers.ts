export type ParseResult =
  | { ok: true; text: string }
  | { ok: false; reason: 'parse_failure' | 'language_not_supported' }

const MIN_MEANINGFUL_CHARS = 50

export async function extractText(
  buffer: Buffer,
  mimeType: string
): Promise<ParseResult> {
  try {
    let text: string

    if (mimeType === 'application/pdf') {
      // PDF parsing not yet implemented; return error for now
      // In production, use a proper PDF library like pdfjs-dist with careful Node.js setup
      return { ok: false, reason: 'parse_failure' }
    } else {
      text = buffer.toString('utf-8')
    }

    if (text.trim().length < MIN_MEANINGFUL_CHARS) {
      return { ok: false, reason: 'parse_failure' }
    }

    const wordMatches = text.match(/[a-zA-Z]{3,}/g) ?? []
    const totalWords = text.match(/\S+/g)?.length ?? 1
    if (wordMatches.length / totalWords < 0.4) {
      return { ok: false, reason: 'language_not_supported' }
    }

    return { ok: true, text: text.trim() }
  } catch {
    return { ok: false, reason: 'parse_failure' }
  }
}
