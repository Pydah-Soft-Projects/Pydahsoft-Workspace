import { useState, useRef, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import {
  DEV_STAGE_PRESETS,
  formatDate,
  isOverdue,
  isPresetStage,
  projectCodeClass,
} from "@/lib/project-utils"
import {
  AlertTriangleIcon,
  CalendarDaysIcon,
  CheckIcon,
  FolderKanbanIcon,
  XIcon,
} from "lucide-react"

const PRIORITY_STYLES = {
  Critical:
    "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-300",
  High:
    "border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-400/25 dark:bg-orange-400/10 dark:text-orange-300",
  Medium:
    "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/25 dark:bg-sky-400/10 dark:text-sky-300",
  Low:
    "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-500/25 dark:bg-slate-400/10 dark:text-slate-300",
}

export function ProjectCode({ code, className }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center rounded-md border px-1.5 font-mono text-[10px] font-bold tracking-wide uppercase",
        projectCodeClass(code),
        className
      )}
    >
      {code || "PRJ"}
    </span>
  )
}

export function SimpleTextStatus({ status, className }) {
  const label = status || "Not Started"
  const lower = label.toLowerCase()
  const dotClass =
    lower === "completed" || lower === "approved" || lower === "testing"
      ? "bg-[#00c5b5]"
      : lower === "progressing" || lower === "in progress"
        ? "bg-sky-500"
        : lower === "started"
          ? "bg-amber-500"
          : lower === "cancelled" || lower === "on hold"
            ? "bg-rose-500"
            : "bg-slate-400"

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-semibold text-foreground",
        className
      )}
    >
      <span className={cn("size-2 shrink-0 rounded-full", dotClass)} />
      <span className="truncate">{label}</span>
    </span>
  )
}

export function PriorityBadge({ priority = "Medium", className }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-5 gap-1 rounded-full px-2 text-[10px] font-bold uppercase tracking-wide",
        PRIORITY_STYLES[priority] || PRIORITY_STYLES.Medium,
        className
      )}
    >
      {priority}
    </Badge>
  )
}

export function DevStatusDropdown({
  value = "Started",
  disabled = false,
  onSave,
  compact = false,
}) {
  const current = (value || "Started").trim()
  const initialIsCustom = !isPresetStage(current)
  const [editingCustom, setEditingCustom] = useState(false)
  const [customText, setCustomText] = useState(initialIsCustom ? current : "")

  const selectValue = editingCustom
    ? "Custom"
    : isPresetStage(current)
      ? current
      : "Custom"

  const handleSelectChange = (nextChoice) => {
    if (!nextChoice) return
    if (nextChoice === "Custom") {
      setCustomText(isPresetStage(current) ? "" : current)
      setEditingCustom(true)
      return
    }
    setEditingCustom(false)
    if (nextChoice !== current) {
      onSave?.(nextChoice)
    }
  }

  const submitCustom = (event) => {
    if (event) event.preventDefault()
    const trimmed = customText.trim()
    if (!trimmed) return
    setEditingCustom(false)
    onSave?.(trimmed)
  }

  return (
    <div className="space-y-1.5">
      <Select
        value={selectValue}
        disabled={disabled}
        onValueChange={handleSelectChange}
      >
        <SelectTrigger
          size={compact ? "sm" : "default"}
          className={cn(
            "w-full bg-background text-xs font-semibold",
            compact ? "h-8" : "h-9"
          )}
          aria-label="Development stage"
        >
          <SelectValue>
            {() => (editingCustom ? "Custom" : current)}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {DEV_STAGE_PRESETS.map((stage) => (
            <SelectItem key={stage} value={stage}>
              {stage}
            </SelectItem>
          ))}
          <SelectItem value="Custom">Custom (type status…)</SelectItem>
        </SelectContent>
      </Select>

      {editingCustom ? (
        <form onSubmit={submitCustom} className="flex items-center gap-1.5">
          <Input
            autoFocus
            value={customText}
            onChange={(event) => setCustomText(event.target.value)}
            placeholder="Type custom status…"
            className="h-8 flex-1 text-xs"
            disabled={disabled}
          />
          <Button
            type="submit"
            size="icon-sm"
            disabled={disabled || !customText.trim()}
            className="size-8 shrink-0 bg-[#00c5b5] text-[#061638] hover:bg-[#19d6c6]"
            title="Save custom status"
          >
            <CheckIcon className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => setEditingCustom(false)}
            className="size-8 shrink-0"
            title="Cancel"
          >
            <XIcon className="size-3.5" />
          </Button>
        </form>
      ) : null}
    </div>
  )
}

export function EmptyState({
  icon: Icon = FolderKanbanIcon,
  title,
  description,
  action,
  className,
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center",
        className
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-2xl bg-[#eef3fb] text-[#071c46] dark:bg-[#00c5b5]/12 dark:text-[#19d6c6]">
        <Icon className="size-6" />
      </div>
      <h3 className="mt-3 text-sm font-bold text-foreground">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function DeadlineMeta({ deadline, status, className }) {
  if (!deadline) return null
  const overdue = isOverdue(deadline, status)
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[11px] font-medium",
        overdue ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground",
        className
      )}
    >
      {overdue ? (
        <AlertTriangleIcon className="size-3.5" />
      ) : (
        <CalendarDaysIcon className="size-3.5" />
      )}
      {formatDate(deadline)}
    </span>
  )
}

export function MetaRow({ children, className }) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 text-xs",
        className
      )}
    >
      {children}
    </div>
  )
}

export function MetaLabel({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
      {children}
    </span>
  )
}

export function MetaValue({ children, className }) {
  return (
    <span
      className={cn(
        "truncate text-right font-semibold text-foreground",
        className
      )}
    >
      {children}
    </span>
  )
}

export function DeveloperMultiSelect({
  employees = [],
  selectedIds = [],
  onChange,
  emptyLabel = "No people available",
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const ref = useRef(null)
  const selectedSet = new Set((selectedIds || []).map(String))

  useEffect(() => {
    if (!open) return
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [open])

  const toggle = (empId) => {
    const idStr = String(empId)
    const next = new Set(selectedSet)
    if (next.has(idStr)) next.delete(idStr)
    else next.add(idStr)
    onChange?.(Array.from(next))
  }

  const selectedPeople = employees.filter((e) => selectedSet.has(String(e._id)))

  const filtered = employees.filter((emp) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      emp.name?.toLowerCase().includes(q) ||
      emp.role?.toLowerCase().includes(q) ||
      emp.designation?.toLowerCase().includes(q)
    )
  })

  const ROLE_STYLES = {
    superadmin:   "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-400/10 dark:text-purple-300 dark:border-purple-400/25",
    superior:     "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-400/10 dark:text-indigo-300 dark:border-indigo-400/25",
    manager:      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-400/10 dark:text-blue-300 dark:border-blue-400/25",
    teamlead:     "bg-[#e8fbf8] text-[#009e91] border-[#9be9e2] dark:bg-[#00c5b5]/10 dark:text-[#19d6c6] dark:border-[#00c5b5]/25",
    employee:     "bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-400/10 dark:text-slate-300 dark:border-slate-500/25",
  }

  const roleStyle = (role) =>
    ROLE_STYLES[role?.toLowerCase()] || ROLE_STYLES.employee

  if (employees.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border px-3 py-2.5 text-xs text-muted-foreground">
        {emptyLabel}
      </div>
    )
  }

  return (
    <div className="relative" ref={ref}>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-lg border bg-background px-3 text-xs transition-colors",
          open
            ? "border-[#00c5b5] ring-2 ring-[#00c5b5]/20"
            : "border-input hover:border-[#00c5b5]/60"
        )}
      >
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {selectedPeople.length === 0 ? (
            <span className="text-muted-foreground">Select people…</span>
          ) : selectedPeople.length <= 3 ? (
            selectedPeople.map((emp) => (
              <span
                key={emp._id}
                className="inline-flex items-center gap-1 rounded-md border border-[#00c5b5]/30 bg-[#00c5b5]/10 px-1.5 py-0.5 text-[11px] font-semibold text-[#009e91] dark:text-[#19d6c6]"
              >
                {emp.name}
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); toggle(emp._id) }}
                  className="ml-0.5 opacity-60 hover:opacity-100"
                >
                  <XIcon className="size-2.5" />
                </button>
              </span>
            ))
          ) : (
            <span className="text-xs font-semibold text-foreground">
              {selectedPeople.length} people selected
            </span>
          )}
        </span>
        <svg
          className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
          viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
        >
          <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Dropdown panel */}
      {open && (
        <div className="absolute z-50 mt-1.5 w-full overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-lg">
          {/* Search */}
          <div className="border-b border-border px-2 py-2">
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or role…"
              className="h-7 w-full rounded-md border border-input bg-background px-2 text-xs placeholder:text-muted-foreground focus:border-[#00c5b5] focus:outline-none"
            />
          </div>

          {/* List */}
          <div className="max-h-52 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                No matches found
              </div>
            ) : (
              filtered.map((emp) => {
                const idStr = String(emp._id)
                const checked = selectedSet.has(idStr)
                return (
                  <button
                    key={idStr}
                    type="button"
                    onClick={() => toggle(idStr)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-xs transition-colors",
                      checked
                        ? "bg-[#00c5b5]/10 text-foreground"
                        : "hover:bg-muted/60"
                    )}
                  >
                    {/* Tick box */}
                    <span
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded border transition-colors",
                        checked
                          ? "border-[#00c5b5] bg-[#00c5b5]"
                          : "border-border bg-background"
                      )}
                    >
                      {checked && (
                        <CheckIcon className="size-2.5 stroke-[3] text-white" />
                      )}
                    </span>

                    {/* Avatar initial */}
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#071c46] text-[10px] font-bold text-white dark:bg-[#00c5b5]/20 dark:text-[#19d6c6]">
                      {(emp.name || "?").charAt(0).toUpperCase()}
                    </span>

                    {/* Name */}
                    <span className="min-w-0 flex-1 truncate text-left font-semibold text-foreground">
                      {emp.name}
                    </span>

                    {/* Role badge */}
                    <span
                      className={cn(
                        "shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                        roleStyle(emp.role)
                      )}
                    >
                      {emp.role || "employee"}
                    </span>
                  </button>
                )
              })
            )}
          </div>

          {/* Footer */}
          {selectedPeople.length > 0 && (
            <div className="flex items-center justify-between border-t border-border px-3 py-2">
              <span className="text-[11px] text-muted-foreground">
                {selectedPeople.length} selected
              </span>
              <button
                type="button"
                onClick={() => onChange?.([])}
                className="text-[11px] font-bold text-rose-500 hover:text-rose-600"
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export { FolderKanbanIcon }
