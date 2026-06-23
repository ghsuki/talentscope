import { NextRequest, NextResponse } from 'next/server'
import { extractText } from '@/lib/parsers'
import { stripPII } from '@/lib/anonymize'
import { buildSystemPrompt, buildUserMessage } from '@/lib/screening-prompt'
import { getAnthropicClient, MODEL, MAX_TOKENS } from '@/lib/anthropic-client'
import { ScreeningResultSchema, ErrorResultSchema } from '@/lib/schema'
import type { ScreeningResult, ErrorResult } from '@/lib/schema'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(request: NextRequest) {
  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json(
      { error: 'Invalid multipart form data' },
      { status: 400 }
    )
  }

  const jdEntry = formData.get('jd')
  const resumeEntries = formData.getAll('resumes[]')

  if (!jdEntry || resumeEntries.length === 0) {
    return NextResponse.json(
      { error: 'Form must include jd and at least one resumes[] entry' },
      { status: 400 }
    )
  }

  let jdText: string
  if (typeof jdEntry === 'string') {
    jdText = jdEntry
  } else {
    const jdBuffer = Buffer.from(await (jdEntry as File).arrayBuffer())
    const parsed = await extractText(jdBuffer, (jdEntry as File).type)
    if (!parsed.ok) {
      return NextResponse.json(
        { error: `Job description could not be parsed: ${parsed.reason}` },
        { status: 422 }
      )
    }
    jdText = parsed.text
  }

  const results: Array<ScreeningResult | ErrorResult> = []
  const client = getAnthropicClient()

  for (let i = 0; i < resumeEntries.length; i++) {
    const entry = resumeEntries[i]
    const candidateId = `candidate_${String(i + 1).padStart(3, '0')}`
    const filename =
      typeof entry === 'string' ? undefined : (entry as File).name

    let resumeText: string
    if (typeof entry === 'string') {
      resumeText = entry
    } else {
      const buffer = Buffer.from(await (entry as File).arrayBuffer())
      const parsed = await extractText(buffer, (entry as File).type)
      if (!parsed.ok) {
        results.push({
          candidate_id: candidateId,
          status: 'UNPROCESSABLE',
          reason: parsed.reason,
          filename,
        } as ErrorResult)
        continue
      }
      resumeText = parsed.text
    }

    const hasWorkHistory = /(\d{4}|\bpresent\b|\bcurrent\b)/i.test(resumeText)
    if (!hasWorkHistory) {
      results.push({
        candidate_id: candidateId,
        status: 'FLAGGED_FOR_REVIEW',
        reason: 'no_work_history',
        filename,
      } as ErrorResult)
      continue
    }

    const anonymizedText = stripPII(resumeText)

    try {
      const message = await client.messages.create({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system: buildSystemPrompt(),
        messages: [
          {
            role: 'user',
            content: buildUserMessage({
              candidateId,
              jobDescription: jdText,
              resumeText: anonymizedText,
            }),
          },
        ],
      })

      const rawContent = message.content[0]
      if (rawContent.type !== 'text') {
        throw new Error('Unexpected non-text response from model')
      }

      let jsonText = rawContent.text

      // Strip markdown code fences if present
      const jsonMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)```/)
      if (jsonMatch) {
        jsonText = jsonMatch[1].trim()
      }

      const parsed = JSON.parse(jsonText)
      const validated = ScreeningResultSchema.parse(parsed)
      results.push(validated)
    } catch (err) {
      results.push({
        candidate_id: candidateId,
        status: 'UNPROCESSABLE',
        reason: 'parse_failure',
        filename,
      } as ErrorResult)
    }
  }

  return NextResponse.json({ results })
}
