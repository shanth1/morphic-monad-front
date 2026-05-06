import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function ArchitecturePage() {
  return (
    <div className="flex flex-col h-screen w-screen bg-black relative overflow-hidden">
      {/* Кнопка назад */}
      <div className="absolute top-6 left-6 z-50">
        <Link href="/">
          <button className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-white/40 hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to Workspace
          </button>
        </Link>
      </div>

      {/* Сетка на фоне (кинематографичность) */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />

      {/* Центр */}
      <div className="flex-1 flex flex-col items-center justify-center z-10 space-y-4 text-center">
        <div className="w-24 h-24 border border-white/10 rounded-3xl flex items-center justify-center bg-white/[0.02] mb-4">
          <div className="w-12 h-12 rounded-full border border-[#0055FF]/50 shadow-[0_0_40px_#0055FF] animate-pulse" />
        </div>
        <h1 className="text-2xl font-light tracking-widest text-white">INTERACTIVE TOPOLOGY</h1>
        <p className="text-[11px] font-mono text-white/30 tracking-widest uppercase">
          Playground is under construction
        </p>
      </div>
    </div>
  )
}
