import { z } from 'zod'

export const ReasonSchema = z.object({
  label: z.string(),
  evidence: z.string(),
  signal: z.enum(['positive', 'gap']),
})

export const ScreeningResultSchema = z.object({
  candidate_id: z.string(),
  recommendation: z.enum(['recommend', 'hold', 'reject']),
  confidence: z.number().min(0).max(1),
  must_have_coverage: z.number().min(0).max(1),
  nice_to_have_coverage: z.number().min(0).max(1),
  reasons: z.array(ReasonSchema),
  flags: z.array(
    z.enum(['bias_risk', 'low_confidence', 'unusual_format', 'incomplete_data'])
  ),
})

export const ErrorResultSchema = z.object({
  candidate_id: z.string(),
  status: z.enum(['UNPROCESSABLE', 'FLAGGED_FOR_REVIEW']),
  reason: z.enum([
    'language_not_supported',
    'parse_failure',
    'no_work_history',
  ]),
  filename: z.string().optional(),
})

export const ApiResponseSchema = z.object({
  results: z.array(z.union([ScreeningResultSchema, ErrorResultSchema])),
})

export type Reason = z.infer<typeof ReasonSchema>
export type ScreeningResult = z.infer<typeof ScreeningResultSchema>
export type ErrorResult = z.infer<typeof ErrorResultSchema>
export type ApiResponse = z.infer<typeof ApiResponseSchema>
