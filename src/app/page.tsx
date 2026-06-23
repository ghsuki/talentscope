import { UploadForm } from '@/components/UploadForm'

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 px-6 py-4 shadow-sm">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-2xl font-bold text-slate-800">TalentScope</h1>
          <p className="text-sm text-slate-600">AI-Powered Resume Screening</p>
        </div>
      </header>
      <div className="max-w-5xl mx-auto px-6 py-10">
        <UploadForm />
      </div>
    </main>
  )
}
