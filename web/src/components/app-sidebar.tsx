"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  ArrowLeftRight,
  Repeat,
  Wallet,
  Target,
  Settings2,
  Receipt,
} from "lucide-react"

import { NavUser } from "@/components/nav-user"
import { Logo } from "@/components/brand/logo"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"

const navGroups = [
  {
    label: "Money",
    items: [
      { href: "/app", label: "Dashboard", icon: LayoutDashboard },
      { href: "/app/transactions", label: "Transactions", icon: ArrowLeftRight },
      { href: "/app/recurring", label: "Recurring", icon: Repeat },
      { href: "/app/accounts", label: "Accounts", icon: Wallet },
      { href: "/app/budgets", label: "Budgets", icon: Target },
      { href: "/app/receipts", label: "Receipts", icon: Receipt },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/app/settings", label: "Settings", icon: Settings2 },
    ],
  },
]

function NavGroups() {
  const pathname = usePathname()
  return (
    <>
      {navGroups.map((group) => (
        <SidebarGroup key={group.label}>
          <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/app" && pathname.startsWith(item.href + "/"))
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.label}
                    >
                      <Link href={item.href}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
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
        <NavGroups />
      </SidebarContent>
      <SidebarFooter>
        <NavUser userEmail={userEmail} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
