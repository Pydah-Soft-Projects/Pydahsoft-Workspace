import * as React from "react"
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { useTheme } from "@/components/theme-provider"
import {
  EllipsisVerticalIcon,
  LayoutDashboardIcon,
  Settings2Icon,
  MoonIcon,
  SunIcon,
  LogOutIcon,
} from "lucide-react"

export function NavUser({ user, onSelectTab, canViewSettings, onLogout }) {
  const { isMobile } = useSidebar()
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === "dark"

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "U"

  const subtitle = user?.username
    ? `@${user.username} · ${user?.role || "staff"}`
    : user?.role || "Employee"

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="aria-expanded:bg-sidebar-accent"
              />
            }
          >
            <Avatar className="size-8 rounded-lg">
              <AvatarFallback className="rounded-lg bg-[#00c5b5] text-[#061638] font-bold text-xs">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-semibold text-white">{user?.name || "User"}</span>
              <span className="truncate text-xs text-[#19d6c6]/90 capitalize">
                {subtitle}
              </span>
            </div>
            <EllipsisVerticalIcon className="ml-auto size-4 text-slate-300" />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            className="min-w-56 rounded-xl"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2.5 px-2 py-1.5 text-left text-sm">
                  <Avatar className="size-8 rounded-lg">
                    <AvatarFallback className="rounded-lg bg-[#00c5b5] text-[#061638] font-bold text-xs">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">{user?.name || "User"}</span>
                    <span className="truncate text-xs text-muted-foreground capitalize">
                      {user?.designation || user?.role || "Staff"}
                    </span>
                    <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1 mt-1">System Role</label>
                    <span className="truncate text-xs text-muted-foreground capitalize">
                      {user?.role || "Employee"}
                    </span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => onSelectTab("overview")}>
                <LayoutDashboardIcon className="size-4" />
                <span>Overview</span>
              </DropdownMenuItem>
              {canViewSettings && (
                <DropdownMenuItem onClick={() => onSelectTab("settings")}>
                  <Settings2Icon className="size-4" />
                  <span>Settings</span>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={toggleTheme}>
                {isDark ? (
                  <SunIcon className="size-4 text-[#19d6c6]" />
                ) : (
                  <MoonIcon className="size-4" />
                )}
                <span>{isDark ? "White Theme" : "Black Theme"}</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            <DropdownMenuItem variant="destructive" onClick={onLogout}>
              <LogOutIcon className="size-4" />
              <span>Sign out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
