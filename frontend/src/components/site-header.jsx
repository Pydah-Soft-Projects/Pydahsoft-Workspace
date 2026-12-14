import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ThemeToggle } from "@/components/theme-toggle"
import Icon from "@/components/Icon"
import {
  VideoIcon,
  CalendarIcon,
  UsersIcon,
  CheckIcon,
  ChevronDownIcon,
  PlusIcon,
} from "lucide-react"

const TAB_TITLES = {
  overview: "Overview",
  meetings: "Meetings",
  chat: "Team Chat",
  users: "User Accounts",
  employees: "Employees",
  projects: "Projects & Modules",
  teams: "Teams & Tasks",
  "time-tracker": "Time Tracker",
  reviews: "Approvals Queue",
  "daily-plans": "Daily Work Plans",
  "work-updates": "Work Updates",
  analytics: "Analytics & Reports",
  "audit-logs": "Audit Logs",
  settings: "Settings",
}

function HeaderEmployeeSelector({
  employeeList,
  viewAsEmployeeId,
  setViewAsEmployeeId,
}) {
  const [searchQuery, setSearchQuery] = React.useState("")
  const selectedEmp = employeeList.find(
    (e) => String(e._id) === String(viewAsEmployeeId)
  )

  const filteredEmployees = employeeList.filter(
    (emp) =>
      emp.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (emp.username || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (emp.employeeId || "").toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="h-8 max-w-[220px] justify-between gap-2 border-[#00c5b5]/35 bg-[#00c5b5]/8 hover:bg-[#00c5b5]/15 text-xs font-semibold"
          />
        }
      >
        <span className="flex items-center gap-1.5 truncate">
          <UsersIcon className="size-3.5 shrink-0 text-[#009e91] dark:text-[#19d6c6]" />
          <span className="truncate">
            {selectedEmp ? selectedEmp.name : "All Organization"}
          </span>
        </span>
        <ChevronDownIcon className="size-3.5 shrink-0 opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 p-1.5">
        <DropdownMenuLabel className="px-2 py-1 text-[11px] font-semibold text-muted-foreground">
          View Scope ({employeeList.length} Staff)
        </DropdownMenuLabel>
        {employeeList.length > 5 && (
          <div className="px-1.5 pb-1.5">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter staff..."
              className="h-7 text-xs"
            />
          </div>
        )}
        <DropdownMenuSeparator />
        <div className="max-h-56 overflow-y-auto">
          <DropdownMenuItem
            onClick={() => setViewAsEmployeeId(null)}
            className="justify-between text-xs font-medium"
          >
            <span>All Organization</span>
            {!viewAsEmployeeId && <CheckIcon className="size-3.5 text-[#00c5b5]" />}
          </DropdownMenuItem>
          {filteredEmployees.map((emp) => {
            const isSelected = String(viewAsEmployeeId) === String(emp._id)
            return (
              <DropdownMenuItem
                key={emp._id}
                onClick={() => setViewAsEmployeeId(emp._id)}
                className="justify-between text-xs"
              >
                <span className="truncate">
                  {emp.name}{" "}
                  <span className="text-muted-foreground">
                    @{emp.username || emp.employeeId || "staff"}
                  </span>
                </span>
                {isSelected && <CheckIcon className="size-3.5 text-[#00c5b5]" />}
              </DropdownMenuItem>
            )
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function SiteHeader({
  activeTab,
  subTab,
  setSubTab,
  user,
  employeeList = [],
  viewAsEmployeeId,
  setViewAsEmployeeId,
}) {
  const title = TAB_TITLES[activeTab] || "Workspace"
  const isAdmin = user?.role === "superior" || user?.role === "superadmin"
  const isLeadOrAdmin = isAdmin || user?.role === "teamlead"

  const getMobileCreateEvent = () => {
    if (activeTab === "employees" && isAdmin) return "open-add-employee-modal"
    if (activeTab === "projects" && subTab === "projects" && isAdmin)
      return "open-create-project-modal"
    if (activeTab === "teams" && subTab === "teams" && isAdmin)
      return "open-create-team-modal"
    if (activeTab === "teams" && subTab === "tasks" && isAdmin)
      return "open-create-task-modal"
    if (activeTab === "daily-plans" && isLeadOrAdmin)
      return "open-create-daily-plan-modal"
    if (activeTab === "users" && isAdmin) return "open-create-user-modal"
    return null
  }

  const mobileCreateEvent = getMobileCreateEvent()

  return (
    <header className="relative shrink-0 border-b border-border/80 bg-card/95 backdrop-blur-sm transition-[width,height] ease-linear">
      {/* Signature Campo Top Gradient Accent Bar */}
      <div className="h-[2.5px] w-full bg-gradient-to-r from-[#071c46] via-[#00c5b5] to-[#38bdf8]" />

      <div className="flex min-h-13 flex-wrap items-center justify-between gap-2 px-3 py-2 lg:px-6">
        <div className="flex items-center gap-2 min-w-0">
          <SidebarTrigger className="-ml-1" />
          <Separator
            orientation="vertical"
            className="mx-1 h-4 data-vertical:self-auto"
          />
          <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#00c5b5]/12 border border-[#00c5b5]/25 text-[#009e91] dark:text-[#19d6c6]">
            <Icon name={activeTab} className="size-3.5" />
          </div>
          <h1 className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
            {title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === "meetings" && (
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                onClick={() =>
                  window.dispatchEvent(new CustomEvent("start-instant-meeting"))
                }
                className="h-8 gap-1.5 bg-[#00c5b5] text-[#061638] hover:bg-[#19d6c6] text-xs font-bold"
              >
                <VideoIcon className="size-3.5" />
                <span className="hidden sm:inline">Instant Meeting</span>
                <span className="sm:hidden">Start</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent("open-schedule-meeting-modal")
                  )
                }
                className="h-8 gap-1.5 border-[#071c46]/20 dark:border-border text-xs font-semibold"
              >
                <CalendarIcon className="size-3.5 text-[#00c5b5]" />
                <span>Schedule</span>
              </Button>
            </div>
          )}

          {activeTab === "overview" && isAdmin && employeeList.length > 0 && (
            <HeaderEmployeeSelector
              employeeList={employeeList}
              viewAsEmployeeId={viewAsEmployeeId}
              setViewAsEmployeeId={setViewAsEmployeeId}
            />
          )}

          {activeTab === "projects" && (
            <Tabs value={subTab} onValueChange={setSubTab}>
              <TabsList className="h-8">
                <TabsTrigger value="projects" className="text-xs px-2.5">
                  Projects
                </TabsTrigger>
                <TabsTrigger value="modules" className="text-xs px-2.5">
                  Modules
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}

          {activeTab === "teams" && (
            <Tabs value={subTab} onValueChange={setSubTab}>
              <TabsList className="h-8">
                <TabsTrigger value="teams" className="text-xs px-2.5">
                  Teams
                </TabsTrigger>
                <TabsTrigger value="tasks" className="text-xs px-2.5">
                  Tasks
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}

          {activeTab === "analytics" && (
            <Tabs value={subTab} onValueChange={setSubTab}>
              <TabsList className="h-8">
                <TabsTrigger value="analytics" className="text-xs px-2.5">
                  Analytics
                </TabsTrigger>
                <TabsTrigger value="reports" className="text-xs px-2.5">
                  Reports
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}

          {mobileCreateEvent && (
            <Button
              size="icon-sm"
              onClick={() =>
                window.dispatchEvent(new CustomEvent(mobileCreateEvent))
              }
              className="md:hidden size-8"
              title="Create New"
            >
              <PlusIcon className="size-4" />
            </Button>
          )}

          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
