'use client'

import { useState, useRef } from 'react'
import type { ApiResponse } from '@/lib/schema'
import { ResultsPanel } from './ResultsPanel'
import { ErrorBanner } from './ErrorBanner'

export function UploadForm() {
  const [jd, setJd] = useState<File | null>(null)
  const [resumes, setResumes] = useState<File[]>([])
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<ApiResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const jdInputRef = useRef<HTMLInputElement>(null)
  const resumesInputRef = useRef<HTMLInputElement>(null)

  const handleJdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setJd(e.target.files[0])
    }
  }

  const handleResumesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setResumes(Array.from(e.target.files))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!jd || resumes.length === 0) {
      setError('Please provide a job description and at least one resume.')
      return
    }

    setLoading(true)
    setError(null)
    setResults(null)

    try {
      const formData = new FormData()
      formData.append('jd', jd)
      resumes.forEach((resume) => {
        formData.append('resumes[]', resume)
      })

      const response = await fetch('/api/screen', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Screening failed.')
      }

      const data = await response.json()
      setResults(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred.')
    } finally {
      setLoading(false)
    }
  }

  const handleClear = () => {
    setJd(null)
    setResumes([])
    setResults(null)
    setError(null)
    if (jdInputRef.current) jdInputRef.current.value = ''
    if (resumesInputRef.current) resumesInputRef.current.value = ''
  }

  return (
    <div className="space-y-8">
      {error && <ErrorBanner message={error} />}

      {!results && (
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Job Description *
            </label>
            <input
              ref={jdInputRef}
              type="file"
              accept=".pdf,.txt"
              onChange={handleJdChange}
              className="block w-full text-sm text-slate-600
                file:mr-4 file:py-2 file:px-4
                file:rounded file:border-0
                file:text-sm file:font-semibold
                file:bg-blue-50 file:text-blue-700
                hover:file:bg-blue-100"
            />
            {jd && <p className="mt-2 text-sm text-slate-600">📄 {jd.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Resumes * (multiple files)
            </label>
            <input
              ref={resumesInputRef}
              type="file"
              multiple
              accept=".pdf,.txt"
              onChange={handleResumesChange}
              className="block w-full text-sm text-slate-600
                file:mr-4 file:py-2 file:px-4
                file:rounded file:border-0
                file:text-sm file:font-semibold
                file:bg-green-50 file:text-green-700
                hover:file:bg-green-100"
            />
            {resumes.length > 0 && (
              <div className="mt-2 space-y-1">
                {resumes.map((file, idx) => (
                  <p key={idx} className="text-sm text-slate-600">
                    📄 {file.name}
                  </p>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={loading || !jd || resumes.length === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium
                hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Screening...' : 'Screen Candidates'}
            </button>
          </div>
        </form>
      )}

      {results && (
        <div className="space-y-6">
          <ResultsPanel results={results.results} />
          <button
            onClick={handleClear}
            className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg font-medium
              hover:bg-slate-300"
          >
            Screen Another Batch
          </button>
        </div>
      )}
    </div>
  )
}
