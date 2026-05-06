// src/app/page.tsx
'use client'

import { useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Header } from '@/widgets/Header'
import { CoreWorkspace } from '@/features/workspace/CoreWorkspace'
import { XRayPanel } from '@/features/workspace/XRayPanel'

export default function Home() {
  const [isXRayOpen, setIsXRayOpen] = useState(true)
  const [correlationId, setCorrelationId] = useState<string | null>(null)
  const [activeTenant, setActiveTenant] = useState('tenant-1') // По дефолту как в curl

  return (
    <div className="flex flex-col h-full w-full bg-black relative">
      <Header
        isXRayOpen={isXRayOpen}
        onToggleXRay={() => setIsXRayOpen(!isXRayOpen)}
        activeTenant={activeTenant}
        onTenantChange={t => {
          setActiveTenant(t)
          setCorrelationId(null) // Очищаем логи при смене тенанта
        }}
      />

      <main className="flex-1 relative overflow-hidden flex">
        <CoreWorkspace
          activeTenant={activeTenant}
          onActionStarted={id => {
            setCorrelationId(id)
            setIsXRayOpen(true)
          }}
        />

        <AnimatePresence>
          {isXRayOpen && <XRayPanel correlationId={correlationId} />}
        </AnimatePresence>
      </main>
    </div>
  )
}
