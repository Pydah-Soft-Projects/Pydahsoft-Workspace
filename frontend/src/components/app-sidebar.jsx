import * as React from "react"
import { NavMain } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  LayoutDashboardIcon,
  VideoIcon,
  MessageSquareIcon,
  UsersIcon,
  FolderKanbanIcon,
  NetworkIcon,
  ClockIcon,
  CheckCircle2Icon,
  CalendarCheck2Icon,
  ClipboardListIcon,
  ChartAreaIcon,
  KeyRoundIcon,
  ScrollTextIcon,
  Settings2Icon,
  CodeXmlIcon,
} from "lucide-react"

const ALL_SIDEBAR_ITEMS = [
  { id: "overview", label: "Overview", permKey: "canViewOverview", group: "Workspace", icon: <LayoutDashboardIcon className="size-4" /> },
  { id: "meetings", label: "Meetings", permKey: "canViewMeetings", group: "Workspace", icon: <VideoIcon className="size-4" /> },
  { id: "chat", label: "Team Chat", permKey: "canViewChat", group: "Workspace", icon: <MessageSquareIcon className="size-4" /> },

  { id: "projects", label: "Projects & Modules", permKey: "canViewProjects", group: "Execution", icon: <FolderKanbanIcon className="size-4" /> },
  { id: "teams", label: "Teams & Tasks", permKey: "canViewTeams", group: "Execution", icon: <NetworkIcon className="size-4" /> },
  { id: "daily-plans", label: "Daily Plans", permKey: "canViewDailyPlans", group: "Execution", icon: <CalendarCheck2Icon className="size-4" /> },
  { id: "time-tracker", label: "Time Tracker", permKey: "canViewTimeTracker", group: "Execution", icon: <ClockIcon className="size-4" /> },
  { id: "reviews", label: "Approvals", permKey: "canViewReviews", group: "Execution", icon: <CheckCircle2Icon className="size-4" /> },
  { id: "work-updates", label: "Work Updates", permKey: "canViewWorkUpdates", group: "Execution", icon: <ClipboardListIcon className="size-4" /> },

  { id: "analytics", label: "Analytics & Reports", permKey: "canViewAnalytics", group: "Administration", icon: <ChartAreaIcon className="size-4" /> },
  { id: "employees", label: "Employees", permKey: "canViewEmployees", group: "Administration", icon: <UsersIcon className="size-4" /> },
  { id: "users", label: "User Accounts", permKey: "canViewUsers", group: "Administration", icon: <KeyRoundIcon className="size-4" /> },
  { id: "audit-logs", label: "Audit Logs", permKey: "canViewAuditLogs", group: "Administration", icon: <ScrollTextIcon className="size-4" /> },
  { id: "settings", label: "Settings", permKey: "canViewSettings", group: "Secondary", icon: <Settings2Icon className="size-4" /> },
]

export function getRoleMenuItems(user) {
  if (!user) return ALL_SIDEBAR_ITEMS
  if (user.role === "superadmin") return ALL_SIDEBAR_ITEMS

  const perms = user.permissions || {}

  const allowed = ALL_SIDEBAR_ITEMS.filter((item) => {
    const val = perms[item.permKey]
    if (val !== undefined && val !== null) {
      return val !== "none" && val !== false
    }
    if (user.role === "superior") return true
    if (user.role === "teamlead") {
      return [
        "overview",
        "meetings",
        "chat",
        "users",
        "projects",
        "teams",
        "time-tracker",
        "reviews",
        "daily-plans",
        "work-updates",
        "analytics",
      ].includes(item.id)
    }
    return [
      "overview",
      "meetings",
      "chat",
      "teams",
      "time-tracker",
      "daily-plans",
      "work-updates",
      "analytics",
    ].includes(item.id)
  })

  return allowed.length > 0 ? allowed : ALL_SIDEBAR_ITEMS.slice(0, 1)
}

function SidebarContentInner({ activeTab, setActiveTab, user, onLogout }) {
  const { isMobile, setOpenMobile } = useSidebar()
  const allowedItems = React.useMemo(() => getRoleMenuItems(user), [user])

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId)
    if (isMobile) {
      setOpenMobile(false)
    }
  }

  const groupNames = ["Workspace", "Execution", "Administration"]
  const groups = groupNames
    .map((label) => ({
      label,
      items: allowedItems.filter((item) => item.group === label),
    }))
    .filter((g) => g.items.length > 0)

  const secondaryItems = allowedItems.filter((item) => item.group === "Secondary")
  const canViewChat = allowedItems.some((i) => i.id === "chat")
  const canViewSettings = allowedItems.some((i) => i.id === "settings")

  return (
    <>
      <SidebarHeader className="border-b border-sidebar-border/60 pb-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              onClick={() => handleSelectTab("overview")}
              className="data-[slot=sidebar-menu-button]:p-1.5!"
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#00c5b5] text-[#061638] shadow-sm shadow-[#00c5b5]/30">
                <CodeXmlIcon className="size-4 stroke-[2.5]" />
              </div>
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-extrabold tracking-tight text-white">
                  Pydah<span className="text-[#00c5b5]">Soft</span>
                </span>
                <span className="truncate text-[10px] font-bold uppercase tracking-widest text-[#19d6c6]">
                  Workspace
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <NavMain
          groups={groups}
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          userRole={user?.role}
          canViewChat={canViewChat}
        />
        <NavSecondary
          items={secondaryItems}
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          className="mt-auto"
        />
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/60 pt-2">
        <NavUser
          user={user}
          onSelectTab={handleSelectTab}
          canViewSettings={canViewSettings}
          onLogout={onLogout}
        />
      </SidebarFooter>
    </>
  )
}

export function AppSidebar({ activeTab, setActiveTab, user, onLogout, ...props }) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarContentInner
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        onLogout={onLogout}
      />
    </Sidebar>
  )
}
