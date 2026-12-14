import * as React from "react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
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
  SearchIcon,
  Building2Icon,
} from "lucide-react"

const TAB_TITLES = {
  overview: "Overview",
  meetings: "Meetings",
  chat: "Team Chat",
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
  const [open, setOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState("")
  const containerRef = React.useRef(null)
  const inputRef = React.useRef(null)

  const selectedEmp = employeeList.find(
    (e) => String(e._id) === String(viewAsEmployeeId)
  )

  React.useEffect(() => {
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    const handleEsc = (event) => {
      if (event.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", handleOutside)
    document.addEventListener("keydown", handleEsc)
    return () => {
      document.removeEventListener("mousedown", handleOutside)
      document.removeEventListener("keydown", handleEsc)
    }
  }, [])

  React.useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20)
    } else {
      setSearchQuery("")
    }
  }, [open])

  const filteredEmployees = employeeList.filter(
    (emp) =>
      emp.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (emp.username || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (emp.employeeId || "").toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="inline-flex h-9 max-w-[230px] items-center justify-between gap-2 rounded-xl border border-[#00c5b5]/40 bg-[#00c5b5]/10 px-3 text-xs sm:text-sm font-semibold text-foreground shadow-2xs transition-colors hover:bg-[#00c5b5]/18 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00c5b5]/50"
      >
        <span className="flex items-center gap-2 truncate">
          {selectedEmp ? (
            <UsersIcon className="size-4 shrink-0 text-[#009e91] dark:text-[#19d6c6]" />
          ) : (
            <Building2Icon className="size-4 shrink-0 text-[#009e91] dark:text-[#19d6c6]" />
          )}
          <span className="truncate">
            {selectedEmp ? selectedEmp.name : "All Organization"}
          </span>
        </span>
        <ChevronDownIcon
          className={`size-4 shrink-0 opacity-70 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="border-b border-border px-3 py-2 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Workspace Scope
            </span>
            <span className="text-xs text-muted-foreground">
              {employeeList.length} Staff
            </span>
          </div>

          <div className="border-b border-border p-2">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search employee..."
                className="h-8 w-full rounded-lg border border-input bg-background pl-8 pr-2.5 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:border-[#00c5b5] focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto p-1.5 space-y-0.5">
            <button
              type="button"
              onClick={() => {
                setViewAsEmployeeId(null)
                setOpen(false)
              }}
              className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs sm:text-sm font-semibold transition-colors ${
                !viewAsEmployeeId
                  ? "bg-[#00c5b5]/15 text-[#009e91] dark:text-[#19d6c6]"
                  : "hover:bg-muted text-foreground"
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <Building2Icon className="size-4 shrink-0 text-[#00c5b5]" />
                <span>All Organization</span>
              </span>
              {!viewAsEmployeeId && (
                <CheckIcon className="size-4 shrink-0 text-[#00c5b5]" />
              )}
            </button>

            {filteredEmployees.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                No matching staff found
              </p>
            ) : (
              filteredEmployees.map((emp) => {
                const isSelected = String(viewAsEmployeeId) === String(emp._id)
                return (
                  <button
                    key={emp._id}
                    type="button"
                    onClick={() => {
                      setViewAsEmployeeId(emp._id)
                      setOpen(false)
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs sm:text-sm transition-colors ${
                      isSelected
                        ? "bg-[#00c5b5]/15 text-[#009e91] dark:text-[#19d6c6] font-semibold"
                        : "hover:bg-muted text-foreground"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#071c46] text-white dark:bg-[#00c5b5]/20 dark:text-[#19d6c6] text-xs font-bold">
                        {(emp.name || "E").charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium leading-tight">
                          {emp.name}
                        </span>
                        <span className="block truncate text-[11px] text-muted-foreground leading-tight">
                          @{emp.username || emp.employeeId || "staff"}
                        </span>
                      </span>
                    </span>
                    {isSelected && (
                      <CheckIcon className="size-4 shrink-0 text-[#00c5b5]" />
                    )}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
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
  const isAdmin =
    user?.role === "superior" ||
    user?.role === "superadmin" ||
    user?.role === "manager"
  const isLeadOrAdmin = isAdmin || user?.role === "teamlead"

  const getMobileCreateEvent = () => {
    if (activeTab === "employees" && isAdmin) return "open-add-employee-modal"
    if (activeTab === "projects" && subTab === "projects" && isAdmin)
      return "open-create-project-modal"
    if (activeTab === "projects" && subTab === "modules" && isLeadOrAdmin)
      return "open-create-module-modal"
    if (activeTab === "teams" && subTab === "teams" && isAdmin)
      return "open-create-team-modal"
    if (activeTab === "teams" && subTab === "tasks" && isLeadOrAdmin)
      return "open-create-task-modal"
    if (activeTab === "daily-plans")
      return "open-create-daily-plan-modal"
    return null
  }

  const mobileCreateEvent = getMobileCreateEvent()

  return (
    <header className="relative z-30 shrink-0 border-b border-border/80 bg-card/95 backdrop-blur-sm transition-[width,height] ease-linear">
      <div className="h-[2.5px] w-full bg-gradient-to-r from-[#071c46] via-[#00c5b5] to-[#38bdf8]" />

      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 px-3 py-2 lg:px-6">
        <div className="flex items-center gap-2.5 min-w-0">
          <SidebarTrigger className="-ml-1" />
          <Separator
            orientation="vertical"
            className="mx-1 h-4 data-vertical:self-auto"
          />
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#00c5b5]/12 border border-[#00c5b5]/25 text-[#009e91] dark:text-[#19d6c6]">
            <Icon name={activeTab} className="size-4" />
          </div>
          <h1 className="truncate text-base font-bold tracking-tight text-foreground sm:text-lg">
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
                className="h-9 gap-1.5 bg-[#00c5b5] text-[#061638] hover:bg-[#19d6c6] text-xs sm:text-sm font-bold"
              >
                <VideoIcon className="size-4" />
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
                className="h-9 gap-1.5 border-[#071c46]/20 dark:border-border text-xs sm:text-sm font-semibold"
              >
                <CalendarIcon className="size-4 text-[#00c5b5]" />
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
              <TabsList className="h-9">
                <TabsTrigger value="projects" className="text-xs sm:text-sm px-3">
                  Projects
                </TabsTrigger>
                <TabsTrigger value="modules" className="text-xs sm:text-sm px-3">
                  Modules
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}

          {activeTab === "teams" && (
            <Tabs value={subTab} onValueChange={setSubTab}>
              <TabsList className="h-9">
                <TabsTrigger value="teams" className="text-xs sm:text-sm px-3">
                  Teams
                </TabsTrigger>
                <TabsTrigger value="tasks" className="text-xs sm:text-sm px-3">
                  Tasks
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}

          {activeTab === "analytics" && (
            <Tabs value={subTab} onValueChange={setSubTab}>
              <TabsList className="h-9">
                <TabsTrigger value="analytics" className="text-xs sm:text-sm px-3">
                  Analytics
                </TabsTrigger>
                <TabsTrigger value="reports" className="text-xs sm:text-sm px-3">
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
              className="md:hidden size-9"
              title="Create New"
            >
              <PlusIcon className="size-4" />
            </Button>
          )}

          <ThemeToggle className="size-9" />
        </div>
      </div>
    </header>
  )
}
