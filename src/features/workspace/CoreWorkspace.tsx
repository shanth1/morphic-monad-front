'use client'

import { useState, useCallback, useEffect } from 'react'
import { useDropzone } from 'react-dropzone'
import {
  Search,
  CornerDownLeft,
  ArrowUp,
  File,
  X,
  Box,
  FileText,
  AlertTriangle,
  Download,
  Image as ImageIcon,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface SearchResult {
  document_id: string
  chunk_id: string
  score: number
  text: string
  blob_uri: string
  mime_type: string
}

interface CoreWorkspaceProps {
  onActionStarted: (correlationId: string) => void
  activeTenant: string
}

// Вспомогательный компонент для защищенного рендера картинок из Blob
function SecureImage({ uri, tenantId }: { uri: string; tenantId: string }) {
  const [imgSrc, setImgSrc] = useState<string | null>(null)

  useEffect(() => {
    if (!uri) return
    fetch(`/api/v1/blob?uri=${encodeURIComponent(uri)}`, {
      headers: { 'X-Tenant-ID': tenantId },
    })
      .then(res => res.blob())
      .then(blob => {
        const objectUrl = URL.createObjectURL(blob)
        setImgSrc(objectUrl)
      })
      .catch(err => console.error('Failed to load image blob', err))
  }, [uri, tenantId])

  if (!imgSrc)
    return (
      <div className="w-full h-32 bg-white/5 animate-pulse rounded-lg flex items-center justify-center">
        <ImageIcon className="w-6 h-6 text-white/20" />
      </div>
    )
  return (
    <img
      src={imgSrc}
      alt="Vision context"
      className="w-full h-32 object-cover rounded-lg border border-white/5"
    />
  )
}

export function CoreWorkspace({ onActionStarted, activeTenant }: CoreWorkspaceProps) {
  const [query, setQuery] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [isFocused, setIsFocused] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<SearchResult[] | null>(null)
  const [topK, setTopK] = useState<number>(3)

  // Сброс состояния при смене тенанта
  useEffect(() => {
    setQuery('')
    setResults(null)
    setFiles([])
    setError(null)
  }, [activeTenant])

  const triggerAction = (actionType: 'search' | 'ingest') => {
    const correlationId = crypto.randomUUID()
    onActionStarted(correlationId)
    setIsLoading(true)
    setError(null)
    if (actionType === 'search') setResults(null)
    return correlationId
  }

  const performSearch = async () => {
    if (!query.trim()) return
    const corrId = triggerAction('search')

    try {
      const formData = new FormData()
      formData.append('query_text', query)
      formData.append('top_k', topK.toString())

      const res = await fetch(`/api/v1/search`, {
        method: 'POST',
        headers: {
          'X-Tenant-ID': activeTenant,
          'X-Correlation-ID': corrId,
        },
        body: formData,
        cache: 'no-store', // УБИВАЕМ КЭШИРОВАНИЕ NEXT.JS
      })

      if (res.ok) {
        const data = await res.json()
        setResults(data.results || [])
      } else {
        const errText = await res.text()
        setError(`Search failed ${res.status}: ${errText}`)
      }
    } catch (err) {
      setError('Network Error: Could not connect to the platform.')
    } finally {
      setIsLoading(false)
    }
  }

  const performIngest = async () => {
    if (!query.trim() && files.length === 0) return
    const corrId = triggerAction('ingest')

    try {
      const formData = new FormData()
      if (query.trim()) formData.append('text', query)
      if (files.length > 0) files.forEach(file => formData.append('files', file))

      const res = await fetch(`/api/v1/ingest`, {
        method: 'POST',
        headers: {
          'X-Tenant-ID': activeTenant,
          'X-Correlation-ID': corrId,
        },
        body: formData,
        cache: 'no-store',
      })

      if (res.ok) {
        setQuery('')
        setFiles([])
      } else {
        setError(`Ingest failed ${res.status}`)
      }
    } catch (err) {
      setError('Network Error: Could not connect to the platform.')
    } finally {
      setIsLoading(false)
    }
  }

  const downloadFile = async (uri: string, mimeType: string) => {
    try {
      const res = await fetch(`/api/v1/blob?uri=${encodeURIComponent(uri)}`, {
        headers: { 'X-Tenant-ID': activeTenant },
      })
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      // Генерируем расширение файла (очень упрощенно)
      const ext = mimeType.split('/')[1] || 'bin'
      a.download = `document_${Date.now()}.${ext}`
      a.click()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Failed to download', err)
    }
  }

  const onDrop = useCallback((acceptedFiles: File[]) => {
    setFiles(prev => [...prev, ...acceptedFiles])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, noClick: true })

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isLoading) {
      e.preventDefault()
      if (e.shiftKey) performIngest()
      else performSearch()
    }
  }

  return (
    <section
      {...getRootProps()}
      className="flex-1 flex flex-col items-center relative outline-none w-full h-full overflow-y-auto"
    >
      <input {...getInputProps()} />

      <AnimatePresence>
        {isDragActive && (
          <motion.div
            initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
            animate={{ opacity: 1, backdropFilter: 'blur(12px)' }}
            exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
            className="fixed inset-4 z-50 flex items-center justify-center bg-black/40 border border-white/20 rounded-3xl"
          >
            <div className="flex flex-col items-center gap-4 pointer-events-none">
              <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center animate-bounce">
                <ArrowUp className="w-8 h-8 text-white/80" />
              </div>
              <h2 className="text-2xl font-light tracking-[0.2em] text-white">DROP TO INGEST</h2>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-0">
        <div className="w-[600px] h-[600px] bg-white/[0.015] rounded-full blur-[120px]" />
      </div>

      <motion.div
        animate={{ height: results || isLoading || error ? '8vh' : '30vh' }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="w-full shrink-0"
      />

      <motion.div layout className="z-10 w-full max-w-3xl px-8 flex flex-col gap-4 relative">
        <div
          className={`relative group flex items-center bg-[#050505] transition-all duration-500 rounded-2xl overflow-hidden ${isFocused ? 'border-white/20 shadow-[0_0_40px_rgba(255,255,255,0.05)]' : 'border border-white/10'} ${isLoading ? 'border-[#0055FF]/50 shadow-[0_0_30px_rgba(0,85,255,0.15)]' : ''}`}
        >
          <div
            className={`pl-5 pr-3 transition-colors duration-300 ${isFocused || isLoading ? 'text-white' : 'text-white/30'}`}
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Search className="w-5 h-5" />
            )}
          </div>

          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder={
              isLoading ? 'Processing via Platform...' : 'Search query, or Shift+Enter to ingest...'
            }
            className="flex-1 bg-transparent border-none text-white text-base h-14 focus:ring-0 placeholder:text-white/30 outline-none disabled:opacity-50"
          />

          <div className="pr-5 flex items-center gap-3 pointer-events-none">
            <div
              className={`flex items-center gap-1.5 px-2 py-1 rounded-md border ${query ? 'border-white/30 text-white/80' : 'border-white/10 text-white/30'} text-[10px] font-mono transition-colors`}
            >
              <span>Shift</span>
              <span className="text-[8px]">+</span>
              <CornerDownLeft className="w-3 h-3" />
              <span className="ml-1 uppercase tracking-wider">Ingest</span>
            </div>
            <div
              className={`flex items-center gap-1.5 px-2 py-1 rounded-md border ${query ? 'border-white/80 text-white shadow-[0_0_10px_rgba(255,255,255,0.2)]' : 'border-white/10 text-white/30'} text-[10px] font-mono transition-all`}
            >
              <CornerDownLeft className="w-3 h-3" />
              <span className="ml-1 uppercase tracking-wider">Search</span>
            </div>
          </div>
        </div>

        {/* Секция под строкой поиска: Вывод файлов + Переключатель Top K */}
        <div className="flex items-center justify-between px-2">
          <div className="flex flex-wrap gap-3">
            {files.map((file, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 pl-3 pr-1.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/10"
              >
                <File className="w-4 h-4 text-white/50" />
                <span className="text-xs font-mono text-white/80 max-w-[150px] truncate">
                  {file.name}
                </span>
                <button
                  onClick={() => setFiles(files.filter((_, i) => i !== idx))}
                  className="p-1.5 hover:bg-white/10 rounded-md transition-colors text-white/50 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Top K Selector */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-white/30 uppercase tracking-widest">
              Top K:
            </span>
            <div className="flex items-center bg-white/5 rounded-md p-0.5 border border-white/10">
              {[1, 3, 5, 10].map(k => (
                <button
                  key={k}
                  onClick={() => setTopK(k)}
                  className={`px-2 py-1 text-[10px] font-mono rounded-sm transition-colors ${topK === k ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/80'}`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence mode="wait">
        {error && !isLoading && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="z-10 w-full max-w-3xl mt-8 px-8"
          >
            <div className="flex items-start gap-4 p-5 rounded-2xl bg-red-950/20 border border-red-500/30 shadow-[0_0_40px_rgba(239,68,68,0.1)]">
              <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1">
                <h3 className="text-sm font-medium text-red-400 tracking-wide uppercase">
                  System Exception
                </h3>
                <p className="text-xs font-mono text-red-300/70">{error}</p>
              </div>
            </div>
          </motion.div>
        )}

        {isLoading && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="z-10 w-full max-w-6xl px-8 mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pb-20"
          >
            {[1, 2, 3].map(i => (
              <div
                key={i}
                className="flex flex-col gap-4 p-5 rounded-2xl bg-[#050505] border border-white/5 animate-pulse"
              >
                <div className="flex justify-between border-b border-white/5 pb-3">
                  <div className="w-20 h-4 bg-white/10 rounded" />
                  <div className="w-16 h-4 bg-white/10 rounded" />
                </div>
                <div className="space-y-2 mt-2">
                  <div className="w-full h-3 bg-white/10 rounded" />
                  <div className="w-5/6 h-3 bg-white/10 rounded" />
                  <div className="w-4/6 h-3 bg-white/10 rounded" />
                </div>
              </div>
            ))}
          </motion.div>
        )}

        {results && !isLoading && !error && (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="z-10 w-full max-w-6xl px-8 mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pb-20"
          >
            {results.length === 0 ? (
              <div className="col-span-full text-center text-white/40 font-mono text-sm py-10 border border-white/5 rounded-2xl bg-white/[0.01]">
                No documents found for this query in {activeTenant}.
              </div>
            ) : (
              results.map((res, idx) => (
                <div
                  key={idx}
                  className="flex flex-col gap-4 p-5 rounded-2xl bg-[#050505] border border-white/10 hover:border-white/20 transition-all group shadow-lg"
                >
                  <div className="flex items-center justify-between border-b border-white/5 pb-3">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-white/40 group-hover:text-white/80 transition-colors" />
                      <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest">
                        {res.mime_type || 'Text'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {/* Кнопка скачивания появляется, если есть blob_uri */}
                      {res.blob_uri && (
                        <button
                          onClick={() => downloadFile(res.blob_uri, res.mime_type)}
                          className="p-1 hover:bg-white/10 rounded text-white/40 hover:text-white transition-colors"
                          title="Download source file"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <span className="text-[10px] font-mono px-2 py-1 rounded bg-white/5 text-white/80 border border-white/10">
                        Score: {(res.score * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  {/* Рендерим картинку, если это изображение */}
                  {res.mime_type?.startsWith('image/') && res.blob_uri && (
                    <SecureImage uri={res.blob_uri} tenantId={activeTenant} />
                  )}

                  <div className="flex-1">
                    <p className="text-sm text-white/80 leading-relaxed line-clamp-4">{res.text}</p>
                  </div>

                  <div className="flex flex-col gap-1.5 mt-2 pt-3 border-t border-white/5">
                    <span
                      className="text-[9px] font-mono text-white/30 truncate"
                      title={res.document_id}
                    >
                      DOC: {res.document_id}
                    </span>
                  </div>
                </div>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
