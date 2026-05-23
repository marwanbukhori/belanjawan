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
  HelpCircle,
} from "lucide-react"

import { NavUser } from "@/components/nav-user"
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
import { cn } from "@/lib/utils"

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
      { href: "/app/faq", label: "Help & FAQ", icon: HelpCircle },
    ],
  },
] as const

/** Bronze diamond emblem — same motif as PageHeader, section dividers, etc. */
function BronzeEmblem({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("relative flex size-3.5 items-center justify-center shrink-0", className)}
    >
      <span className="absolute inset-0 rotate-45 border-[1.5px] border-[color:var(--bronze-500)]/80 dark:border-[color:var(--bronze-400)]/80" />
      <span className="size-1 rounded-full bg-[color:var(--bronze-500)] dark:bg-[color:var(--bronze-400)]" />
    </span>
  )
}

function NavGroups() {
  const pathname = usePathname()
  return (
    <>
      {navGroups.map((group) => (
        <SidebarGroup key={group.label} className="px-3">
          <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/50 px-2 mb-1">
            {group.label}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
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
                      className={cn(
                        "rounded-xl h-9 px-3 transition-colors duration-200",
                        // Active = subtle bronze tinted surface with bronze text/icon
                        "data-[active=true]:bg-[color:var(--bronze-100)] data-[active=true]:text-[color:var(--bronze-800)]",
                        "dark:data-[active=true]:bg-[color:var(--bronze-500)]/15 dark:data-[active=true]:text-[color:var(--bronze-200)]",
                        // Default hover
                        "hover:bg-[color:var(--bronze-100)]/60 hover:text-[color:var(--bronze-700)]",
                        "dark:hover:bg-[color:var(--bronze-500)]/10 dark:hover:text-[color:var(--bronze-300)]",
                      )}
                    >
                      <Link href={item.href} className="relative">
                        {/* Left-edge bronze accent strip when active */}
                        {isActive && (
                          <span
                            aria-hidden
                            className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-[3px] rounded-full bg-[color:var(--bronze-500)] dark:bg-[color:var(--bronze-400)]"
                          />
                        )}
                        <item.icon className={cn("size-4", isActive && "text-[color:var(--bronze-700)] dark:text-[color:var(--bronze-300)]")} strokeWidth={2} />
                        <span className="text-[13px] font-medium">{item.label}</span>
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
      {/* HEADER — bronze emblem + wordmark, then a refined household card */}
      <SidebarHeader className="gap-3 px-3 pt-4">
        <div className="flex items-center gap-2.5 px-2 group-data-[collapsible=icon]:justify-center">
          <BronzeEmblem />
          <span className="text-base font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
            Belanjawan.
          </span>
        </div>

        <div className="group-data-[collapsible=icon]:hidden">
          <div className="rounded-xl bg-[color:var(--bronze-100)]/40 dark:bg-[color:var(--bronze-500)]/10 px-3 py-2.5 ring-1 ring-[color:var(--bronze-200)]/40 dark:ring-[color:var(--bronze-500)]/15">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/50">
              Household
            </p>
            <p className="mt-0.5 text-sm font-medium truncate">{householdName}</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="gap-4 pt-2">
        <NavGroups />
      </SidebarContent>

      <SidebarFooter className="border-t border-[color:var(--bronze-200)]/40 dark:border-[color:var(--bronze-800)]/40 pt-2">
        <NavUser userEmail={userEmail} />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}
