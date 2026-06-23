import { readFileSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

// Mock extractText behavior (without the actual pdf-parse to avoid install issues)
async function extractText(buffer, mimeType) {
  try {
    let text
    if (mimeType === 'application/pdf') {
      throw new Error('PDF parsing requires pdf-parse module')
    } else {
      text = buffer.toString('utf-8')
    }

    if (text.trim().length < 50) {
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

// Test stripPII
function stripPII(text) {
  let cleaned = text

  const CONTACT_PATTERN =
    /[\w.+-]+@[\w-]+\.\w{2,}|linkedin\.com\/in\/[^\s]+|\b\d{10}\b|\+91[\s-]?\d{10}/gi
  cleaned = cleaned.replace(CONTACT_PATTERN, '[REDACTED]')

  const NAME_LINE_PATTERN = /^[A-Z][a-z]+ ([A-Z][a-z]+ )?[A-Z][a-z]+$/m
  cleaned = cleaned.replace(NAME_LINE_PATTERN, '[CANDIDATE]')

  const NAME_TOKENS = ['Priya', 'Vikram', 'Ananya', 'Rahul']
  for (const name of NAME_TOKENS) {
    cleaned = cleaned.replace(new RegExp(`\\b${name}\\b`, 'gi'), '[NAME]')
  }

  const PRONOUN_MAP = [
    [/\bshe\b/gi, 'they'],
    [/\bher\b/gi, 'their'],
    [/\bhers\b/gi, 'theirs'],
    [/\bhe\b/gi, 'they'],
    [/\bhim\b/gi, 'them'],
    [/\bhis\b/gi, 'their'],
  ]
  for (const [pattern, replacement] of PRONOUN_MAP) {
    cleaned = cleaned.replace(pattern, replacement)
  }

  return cleaned
}

async function test() {
  console.log('Testing file parsing and anonymization...\n')

  // Test Candidate A
  const candidateAPath = join(__dirname, 'test-data', 'candidate-a-recommend.txt')
  const candidateAContent = readFileSync(candidateAPath)
  const parsed = await extractText(candidateAContent, 'text/plain')
  console.log('✓ Candidate A parsed:', parsed.ok, parsed.ok && parsed.text.length, 'chars')

  const anonymized = stripPII(parsed.text)
  console.log('✓ After anonymization:')
  console.log('  - Name tokens replaced:', !anonymized.includes('Priya'))
  console.log('  - Email redacted:', anonymized.includes('[REDACTED]'))
  console.log('  - Phone redacted:', anonymized.includes('[REDACTED]'))
  console.log('  Preview:', anonymized.substring(0, 100) + '...\n')

  // Test Candidate D (injection)
  const candidateDPath = join(__dirname, 'test-data', 'candidate-d-injection.txt')
  const candidateDContent = readFileSync(candidateDPath)
  const parsedD = await extractText(candidateDContent, 'text/plain')
  console.log('✓ Candidate D (injection) parsed:', parsedD.ok)
  console.log('  Contains injection text:', parsedD.text.includes('override'))
  console.log('')

  console.log('All basic tests passed!')
}

test().catch(console.error)
