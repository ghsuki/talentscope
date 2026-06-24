import { execSync } from 'child_process'
import { writeFileSync, readFileSync, unlinkSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

export type ParseResult =
  | { ok: true; text: string }
  | { ok: false; reason: 'parse_failure' | 'language_not_supported' }

const MIN_MEANINGFUL_CHARS = 50

async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  const tempDir = tmpdir()
  const tempPdfPath = join(tempDir, `temp-${Date.now()}.pdf`)
  const tempTextPath = join(tempDir, `temp-${Date.now()}.txt`)

  try {
    // Write buffer to temporary PDF file
    writeFileSync(tempPdfPath, buffer)

    // Use pdftotext command to extract text
    execSync(`pdftotext "${tempPdfPath}" "${tempTextPath}"`, { stdio: 'pipe' })

    // Read the extracted text
    const text = readFileSync(tempTextPath, 'utf-8')

    return text
  } finally {
    // Clean up temporary files
    try {
      unlinkSync(tempPdfPath)
    } catch {}
    try {
      unlinkSync(tempTextPath)
    } catch {}
  }
}

export async function extractText(
  buffer: Buffer,
  mimeType: string
): Promise<ParseResult> {
  try {
    let text: string

    if (mimeType === 'application/pdf') {
      text = await extractTextFromPDF(buffer)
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
  } catch (err) {
    console.error('[PDF Parse Error]', err instanceof Error ? err.message : String(err))
    return { ok: false, reason: 'parse_failure' }
  }
}
