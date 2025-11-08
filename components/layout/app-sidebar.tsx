"use client"

import * as React from "react"
import NextImage from "next/image"
import {
  BarChart3,
  FileUp,
  Image,
  MessageSquare,
  Facebook,
  Instagram,
  Linkedin,
  Globe,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import type { Dashboard, User } from "@/lib/types/firestore"
import { useRouter } from "next/navigation"

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  userData: User | null
  dashboards: (Dashboard & { id: string })[]
  selectedDashboard: string
  onDashboardChange: (dashboardId: string) => void
}

export function AppSidebar({
  userData,
  dashboards,
  selectedDashboard,
  onDashboardChange,
  ...props
}: AppSidebarProps) {
  const router = useRouter()

  const getPlatformIcon = (dashboard: any) => {
    // For website-development dashboards, use Globe icon
    if (dashboard.type === 'website-development') {
      return Globe;
    }

    // For marketing dashboards, use platform-specific icons
    if (!dashboard.platform) {
      return BarChart3;
    }
    switch (dashboard.platform.toLowerCase()) {
      case 'facebook':
        return Facebook
      case 'instagram':
        return Instagram
      case 'linkedin':
        return Linkedin
      default:
        return BarChart3
    }
  }

  return (
    <Sidebar collapsible="icon" {...props}>

      <SidebarContent className="mt-16">
        {/* Dashboards Section - For Clients */}
        {userData?.role === "client" && dashboards.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>All Social Media</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {dashboards.map((dashboard) => {
                  const PlatformIcon = getPlatformIcon(dashboard)
                  const displayLabel = dashboard.type === 'website-development'
                    ? 'Website Project'
                    : dashboard.platform.charAt(0).toUpperCase() + dashboard.platform.slice(1);
                  return (
                    <SidebarMenuItem key={dashboard.id}>
                      <SidebarMenuButton
                        onClick={() => onDashboardChange(dashboard.id)}
                        isActive={selectedDashboard === dashboard.id}
                        tooltip={dashboard.platformPageName}
                        className="h-auto py-3"
                      >
                        <PlatformIcon className="size-5 shrink-0" />
                        <div className="flex flex-col items-start gap-0.5 min-w-0 flex-1">
                          <span className="text-sm font-medium leading-tight truncate w-full">
                            {dashboard.platformPageName}
                          </span>
                          <span className="text-xs text-muted-foreground capitalize leading-tight">
                            {displayLabel}
                          </span>
                        </div>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}


      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}
