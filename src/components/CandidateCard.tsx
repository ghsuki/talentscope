import type { ScreeningResult, ErrorResult } from '@/lib/schema'

interface CandidateCardProps {
  result: ScreeningResult | ErrorResult
}

function isErrorResult(result: ScreeningResult | ErrorResult): result is ErrorResult {
  return 'status' in result
}

function getBadgeColor(recommendation: string): string {
  switch (recommendation) {
    case 'recommend':
      return 'bg-green-100 text-green-800 border-green-300'
    case 'hold':
      return 'bg-amber-100 text-amber-800 border-amber-300'
    case 'reject':
      return 'bg-red-100 text-red-800 border-red-300'
    default:
      return 'bg-gray-100 text-gray-800 border-gray-300'
  }
}

function getStatusBadgeColor(status: string): string {
  if (status === 'FLAGGED_FOR_REVIEW') {
    return 'bg-amber-100 text-amber-800 border-amber-300'
  }
  return 'bg-red-100 text-red-800 border-red-300'
}

function reasonLabel(reason: string): string {
  switch (reason) {
    case 'language_not_supported':
      return 'Non-English Resume'
    case 'parse_failure':
      return 'Parse Error'
    case 'no_work_history':
      return 'No Work History'
    default:
      return reason
  }
}

export function CandidateCard({ result }: CandidateCardProps) {
  if (isErrorResult(result)) {
    return (
      <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="font-medium text-slate-800">{result.candidate_id}</p>
            {result.filename && (
              <p className="text-sm text-slate-600">📄 {result.filename}</p>
            )}
          </div>
          <span
            className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusBadgeColor(
              result.status
            )}`}
          >
            {result.status}
          </span>
        </div>
        <p className="text-sm text-slate-600 mt-2">
          Reason: <span className="font-medium">{reasonLabel(result.reason)}</span>
        </p>
        <p className="text-xs text-slate-500 mt-1">
          ⓘ This candidate was not auto-rejected and requires HR review.
        </p>
      </div>
    )
  }

  const result_typed = result as ScreeningResult
  const recommendationColor = getBadgeColor(result_typed.recommendation)
  const confidencePercent = Math.round(result_typed.confidence * 100)
  const mustHavePercent = Math.round(result_typed.must_have_coverage * 100)
  const niceToHavePercent = Math.round(result_typed.nice_to_have_coverage * 100)

  return (
    <div className="border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-3">
        <p className="font-medium text-slate-800">{result_typed.candidate_id}</p>
        <span
          className={`px-3 py-1 rounded-full text-sm font-medium border ${recommendationColor}`}
        >
          {result_typed.recommendation.toUpperCase()}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-4">
        <div>
          <p className="text-xs text-slate-600 mb-1">Confidence</p>
          <div className="w-full bg-slate-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full"
              style={{ width: `${confidencePercent}%` }}
            />
          </div>
          <p className="text-xs text-slate-700 font-medium mt-1">{confidencePercent}%</p>
        </div>
        <div>
          <p className="text-xs text-slate-600 mb-1">Must-Have</p>
          <div className="w-full bg-slate-200 rounded-full h-2">
            <div
              className="bg-purple-600 h-2 rounded-full"
              style={{ width: `${mustHavePercent}%` }}
            />
          </div>
          <p className="text-xs text-slate-700 font-medium mt-1">{mustHavePercent}%</p>
        </div>
        <div>
          <p className="text-xs text-slate-600 mb-1">Nice-to-Have</p>
          <div className="w-full bg-slate-200 rounded-full h-2">
            <div
              className="bg-cyan-600 h-2 rounded-full"
              style={{ width: `${niceToHavePercent}%` }}
            />
          </div>
          <p className="text-xs text-slate-700 font-medium mt-1">{niceToHavePercent}%</p>
        </div>
      </div>

      {result_typed.reasons.length > 0 && (
        <div className="mb-3">
          <p className="text-sm font-medium text-slate-700 mb-2">Key Signals</p>
          <ul className="space-y-1">
            {result_typed.reasons.map((reason, idx) => (
              <li key={idx} className="text-sm text-slate-600 flex gap-2">
                <span className="flex-shrink-0">
                  {reason.signal === 'positive' ? '✓' : '✗'}
                </span>
                <div>
                  <span className="font-medium">{reason.label}</span>
                  <br />
                  <span className="text-xs text-slate-500 italic">"{reason.evidence}"</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {result_typed.flags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {result_typed.flags.map((flag) => (
            <span
              key={flag}
              className="px-2 py-1 bg-amber-100 text-amber-800 text-xs rounded-full border border-amber-300"
            >
              ⚠️ {flag}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
