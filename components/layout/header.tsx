'use client'

import Image from 'next/image'
import { LogOut, LayoutDashboard, Menu } from 'lucide-react'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { SidebarTrigger } from '../ui/sidebar'

interface HeaderProps {
  onLogout?: () => void
  showLogout?: boolean
  showSidebarTrigger?: boolean
  showDashboardSwitcher?: boolean
  onDashboardSwitch?: () => void
}

export function Header({
  onLogout,
  showLogout = true,
  showSidebarTrigger = false,
  showDashboardSwitcher = false,
  onDashboardSwitch
}: HeaderProps) {
  const { theme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Get the current theme (resolvedTheme handles 'system' theme)
  const currentTheme = mounted ? (resolvedTheme || theme) : 'light'
  const logoSrc = currentTheme === 'dark' ? '/WWAWhite.png' : '/WWABlack.png'

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b bg-background px-4 lg:px-6">
      <div className="flex items-center gap-4">
        {showSidebarTrigger && (
          <SidebarTrigger className="lg:hidden h-10" aria-label="Toggle sidebar" />
        )}
        <Image
          src={logoSrc}
          alt="We Will Australia"
          width={150}
          height={40}
          className="w-auto h-8"
          priority
        />
      </div>
      <div className="flex items-center gap-2">
        {showDashboardSwitcher && onDashboardSwitch && (
          <button
            onClick={onDashboardSwitch}
            className="rounded-none bg-secondary hover:bg-secondary/80 px-3 sm:px-4 py-2 flex items-center gap-2 transition-colors h-10"
            aria-label="Switch Dashboard"
          >
            <LayoutDashboard className="size-4 sm:size-4" />
            <span className="hidden sm:inline text-sm">Switch Dashboard</span>
          </button>
        )}
        <ThemeToggle />
        {showLogout && onLogout && (
          <button
            onClick={onLogout}
            className="rounded-none bg-primary hover:bg-primary/90 text-primary-foreground px-3 sm:px-4 py-2 flex items-center gap-2 transition-colors h-10"
            aria-label="Logout"
          >
            <LogOut className="size-4 sm:size-4" />
            <span className="hidden sm:inline text-sm">Logout</span>
          </button>
        )}
      </div>
    </header>
  )
}
