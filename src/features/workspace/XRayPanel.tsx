'use client'

import { useEffect, useState, useRef } from 'react'
import { motion } from 'framer-motion'

// Структура под твои реальные логи от бэкенда
interface PlatformEvent {
  source?: string
  type: string
  data?: any
}

interface XRayPanelProps {
  correlationId: string | null
}

export function XRayPanel({ correlationId }: XRayPanelProps) {
  const [logs, setLogs] = useState<PlatformEvent[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!correlationId) {
      setLogs([])
      return
    }

    setLogs([])

    // ВАЖНО: Подключаемся НАПРЯМУЮ к бэкенду, минуя прокси Next.js
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'
    const eventSource = new EventSource(`/api/v1/events/stream?correlation_id=${correlationId}`)

    eventSource.onmessage = event => {
      try {
        const parsedData = JSON.parse(event.data)
        if (!parsedData || !parsedData.type) return
        setLogs(prev => [...prev, parsedData])
      } catch (err) {
        console.error('Failed to parse event data', err)
      }
    }

    eventSource.onerror = () => {
      console.log(`SSE Stream ended/interrupted for: ${correlationId}`)
      eventSource.close()
    }

    return () => {
      eventSource.close()
    }
  }, [correlationId])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [logs])

  return (
    <motion.aside
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="absolute right-6 top-6 bottom-6 w-[420px] rounded-2xl border border-white/10 bg-[#050505]/80 backdrop-blur-2xl shadow-2xl flex flex-col z-40 overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-white/50 uppercase tracking-[0.2em]">
            Trace // Events
          </span>
        </div>
        <div className="flex items-center gap-2">
          {correlationId ? (
            <>
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
              <span className="text-[10px] font-mono text-green-500 uppercase tracking-widest">
                Live
              </span>
            </>
          ) : (
            <>
              <div className="w-2 h-2 bg-white/20 rounded-full" />
              <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest">
                Idle
              </span>
            </>
          )}
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 p-5 overflow-y-auto font-mono text-xs leading-relaxed space-y-4 scroll-smooth"
      >
        {!correlationId && (
          <div className="text-white/20">Waiting for actions (Ingest/Search)...</div>
        )}

        {correlationId && logs.length === 0 && (
          <div className="text-white/20 animate-pulse">
            Connecting to stream [{correlationId.slice(0, 8)}...]
          </div>
        )}

        {logs.map((log, idx) => {
          // Делаем красивую расцветку в зависимости от воркера/модуля
          const isEmbedder = log.source?.includes('embedder')
          const isGateway = log.source?.includes('gateway')
          const badgeColor = isEmbedder
            ? 'text-[#00FF66] border-[#00FF66]/20 bg-[#00FF66]/5'
            : isGateway
              ? 'text-[#0055FF] border-[#0055FF]/20 bg-[#0055FF]/5'
              : 'text-white/80 border-white/20 bg-white/5'

          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-1.5 pb-3 border-b border-white/[0.04] last:border-0"
            >
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded border uppercase tracking-wider ${badgeColor}`}
                >
                  {log.source || 'SYSTEM'}
                </span>
                <span className="text-[10px] text-white/60 tracking-wider">{log.type}</span>
              </div>

              {log.data && (
                <div className="text-white/40 text-[10px] break-words mt-1 p-2 bg-white/[0.02] rounded border border-white/[0.02]">
                  {JSON.stringify(log.data)}
                </div>
              )}
            </motion.div>
          )
        })}
      </div>
    </motion.aside>
  )
}
