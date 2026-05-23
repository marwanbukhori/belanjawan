"use client"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { ChevronsUpDownIcon, LogOutIcon, Moon, Monitor, Sun, Gem } from "lucide-react"
import { useTheme } from "next-themes"
import { signOutAction } from "@/lib/auth/sign-out-action"
import { cn } from "@/lib/utils"

function getInitials(email: string): string {
  const parts = email.split("@")[0].split(/[._-]/)
  return (
    parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || (email[0] ?? "?").toUpperCase()
  )
}

function getDisplayName(email: string): string {
  const local = email.split("@")[0]
  const first = local.split(/[._-]/)[0] ?? local
  return first.charAt(0).toUpperCase() + first.slice(1)
}

/** Bronze circular avatar with subtle glow — matches mobile More sheet */
function BronzeAvatar({ initials, size = "md" }: { initials: string; size?: "sm" | "md" }) {
  const s = size === "sm" ? "size-8 text-[11px]" : "size-9 text-xs"
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-full font-semibold shrink-0",
        "bg-[color:var(--bronze-500)] text-white",
        "ring-1 ring-[color:var(--bronze-300)]/40",
        "shadow-[0_4px_12px_-4px_rgba(163,133,102,0.4)]",
        s,
      )}
    >
      {initials}
    </span>
  )
}

export function NavUser({ userEmail }: { userEmail: string }) {
  const { isMobile } = useSidebar()
  const initials = getInitials(userEmail)
  const displayName = getDisplayName(userEmail)
  const { theme, setTheme } = useTheme()
  const currentTheme = theme ?? "system"

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className={cn(
                "h-auto py-2.5 rounded-xl transition-colors",
                "hover:bg-[color:var(--bronze-100)]/50 dark:hover:bg-[color:var(--bronze-500)]/10",
                "aria-expanded:bg-[color:var(--bronze-100)]/60 dark:aria-expanded:bg-[color:var(--bronze-500)]/15",
              )}
            >
              <BronzeAvatar initials={initials} />
              <div className="grid flex-1 text-left leading-tight min-w-0">
                <span className="truncate text-sm font-medium">{displayName}</span>
                <span className="truncate text-[11px] text-sidebar-foreground/60">{userEmail}</span>
              </div>
              <ChevronsUpDownIcon className="ml-auto size-4 text-sidebar-foreground/50" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            className="min-w-64 rounded-xl"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={6}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-3 px-2 py-2.5">
                  <BronzeAvatar initials={initials} size="sm" />
                  <div className="grid flex-1 text-left leading-tight min-w-0">
                    <span className="truncate text-sm font-medium">{displayName}</span>
                    <span className="truncate text-[11px] text-muted-foreground">{userEmail}</span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="text-sm">
                <Sun className="size-4 dark:hidden" />
                <Moon className="size-4 hidden dark:block" />
                <span>Theme</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="rounded-xl">
                <DropdownMenuRadioGroup value={currentTheme} onValueChange={setTheme}>
                  <DropdownMenuRadioItem value="light"><Sun className="size-4 mr-2" /> Light</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="dark"><Moon className="size-4 mr-2" /> Dark</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="bronze"><Gem className="size-4 mr-2" /> Bronze</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="system"><Monitor className="size-4 mr-2" /> System</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>

            <DropdownMenuSeparator />

            <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10">
              <form action={signOutAction} className="w-full">
                <button type="submit" className="flex w-full items-center gap-2 text-sm">
                  <LogOutIcon className="size-4" />
                  Sign out
                </button>
              </form>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
