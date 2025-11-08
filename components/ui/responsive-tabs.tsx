'use client'

import * as React from 'react'
import { ChevronDown } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface ResponsiveTabsProps {
  defaultValue: string
  tabs: Array<{
    value: string
    label: string
    mobileLabel?: string
    content: React.ReactNode
  }>
  className?: string
}

export function ResponsiveTabs({ defaultValue, tabs, className }: ResponsiveTabsProps) {
  const [activeTab, setActiveTab] = React.useState(defaultValue)

  const activeTabLabel = tabs.find(tab => tab.value === activeTab)?.label || tabs[0].label

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className={className}>
      {/* Desktop: Regular Tabs */}
      <TabsList className="hidden lg:grid w-full" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
        {tabs.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value} className="text-xs sm:text-sm">
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>

      {/* Mobile & Tablet: Dropdown */}
      <div className="lg:hidden mb-4 mx-2">
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center justify-between w-full rounded-none border border-input bg-background px-4 py-2 text-sm ring-offset-background hover:bg-accent hover:text-accent-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
            <span>{activeTabLabel}</span>
            <ChevronDown className="size-4 ml-2" />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width]">
            {tabs.map((tab) => (
              <DropdownMenuItem
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className="cursor-pointer"
              >
                {tab.mobileLabel || tab.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Tab Content */}
      {tabs.map((tab) => (
        <TabsContent key={tab.value} value={tab.value}>
          {tab.content}
        </TabsContent>
      ))}
    </Tabs>
  )
}
