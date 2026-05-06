'use client'

import Link from 'next/link'
import { Activity, Hexagon, TerminalSquare } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'

interface HeaderProps {
  isXRayOpen: boolean
  onToggleXRay: () => void
  activeTenant: string
  onTenantChange: (tenant: string) => void
}

export function Header({ isXRayOpen, onToggleXRay, activeTenant, onTenantChange }: HeaderProps) {
  return (
    <header className="flex items-center justify-between px-6 py-4 border-b border-white/[0.04] bg-black z-50">
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-3">
          <Hexagon className="w-5 h-5 text-white/90" strokeWidth={1.5} />
          <span className="font-medium tracking-widest text-xs uppercase text-white">
            Morphic Monad
          </span>
        </div>

        <div className="h-5 w-[1px] bg-white/[0.08]" />

        {/* Интерактивный селектор тенантов */}
        <Select value={activeTenant} onValueChange={onTenantChange}>
          <SelectTrigger className="w-[160px] h-8 bg-transparent border-none text-xs text-white/60 focus:ring-0 shadow-none px-2 hover:text-white transition-colors">
            <SelectValue placeholder="Workspace" />
          </SelectTrigger>
          <SelectContent className="bg-[#050505] border-white/[0.08] text-white/70">
            <SelectItem
              value="tenant-a"
              className="text-xs py-2 focus:bg-white/[0.06] focus:text-white cursor-pointer"
            >
              Tenant A
            </SelectItem>
            <SelectItem
              value="tenant-b"
              className="text-xs py-2 focus:bg-white/[0.06] focus:text-white cursor-pointer"
            >
              Tenant B
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          onClick={onToggleXRay}
          className={`h-8 text-xs rounded-md px-3 border transition-all ${
            isXRayOpen
              ? 'bg-white/[0.08] text-white border-white/[0.1]'
              : 'text-white/50 hover:text-white hover:bg-white/[0.04] border-transparent'
          }`}
        >
          <TerminalSquare className="w-4 h-4 mr-2" />
          X-Ray Trace
        </Button>

        <div className="h-5 w-[1px] bg-white/[0.08]" />

        <Link href="/architecture">
          <Button
            variant="ghost"
            className="h-8 text-xs text-white/50 hover:text-white hover:bg-white/[0.04] rounded-md px-3 border border-transparent hover:border-white/[0.08] transition-all"
          >
            <Activity className="w-4 h-4 mr-2" />
            Architecture
          </Button>
        </Link>
      </div>
    </header>
  )
}
