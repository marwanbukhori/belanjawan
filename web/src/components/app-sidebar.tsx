"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboardIcon,
  ReceiptIcon,
  WalletIcon,
  SettingsIcon,
} from "lucide-react"

import { NavUser } from "@/components/nav-user"
import { Logo } from "@/components/brand/logo"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"

const navItems = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboardIcon },
  { href: "/app/transactions", label: "Transactions", icon: ReceiptIcon },
  { href: "/app/accounts", label: "Accounts", icon: WalletIcon },
  { href: "/app/settings", label: "Settings", icon: SettingsIcon },
]

function NavItems() {
  const pathname = usePathname()
  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/app" && pathname.startsWith(item.href + "/"))
            return (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  render={<Link href={item.href} />}
                  isActive={isActive}
                  tooltip={item.label}
                >
                  <item.icon />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

export function AppSidebar({
  householdName,
  userEmail,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  householdName: string
  userEmail: string
}) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <div className="flex h-12 items-center px-2">
          <Logo size="sm" />
        </div>
        <div className="px-2 pb-2 group-data-[collapsible=icon]:hidden">
          <p className="text-xs text-sidebar-foreground/60 uppercase tracking-wide">Household</p>
          <p className="text-sm font-medium truncate">{householdName}</p>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <NavItems />
      </SidebarContent>
      <SidebarFooter>
        <NavUser userEmail={userEmail} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
