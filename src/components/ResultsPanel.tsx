import type { ScreeningResult, ErrorResult } from '@/lib/schema'
import { CandidateCard } from './CandidateCard'

interface ResultsPanelProps {
  results: (ScreeningResult | ErrorResult)[]
}

export function ResultsPanel({ results }: ResultsPanelProps) {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold text-slate-800 mb-4">
        Screening Results ({results.length} candidate{results.length !== 1 ? 's' : ''})
      </h2>
      <div className="space-y-4">
        {results.map((result) => (
          <CandidateCard key={result.candidate_id} result={result} />
        ))}
      </div>
    </div>
  )
}
