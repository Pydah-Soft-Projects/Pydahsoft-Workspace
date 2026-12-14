import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
  emptyLabel = "No developers available",
}) {
  const selectedSet = new Set((selectedIds || []).map(String))

  const toggle = (empId) => {
    const idStr = String(empId)
    const next = new Set(selectedSet)
    if (next.has(idStr)) next.delete(idStr)
    else next.add(idStr)
    onChange?.(Array.from(next))
  }

  if (employees.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border px-3 py-2.5 text-xs text-muted-foreground">
        {emptyLabel}
      </div>
    )
  }

  return (
    <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-border bg-muted/20 p-2">
      {employees.map((emp) => {
        const idStr = String(emp._id)
        const checked = selectedSet.has(idStr)
        return (
          <label
            key={idStr}
            className={cn(
              "flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition-colors",
              checked
                ? "bg-[#00c5b5]/12 text-foreground"
                : "hover:bg-muted/60"
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <Checkbox
                checked={checked}
                onCheckedChange={() => toggle(idStr)}
              />
              <span className="truncate font-medium">{emp.name}</span>
            </span>
            {emp.designation ? (
              <span className="shrink-0 text-[10px] text-muted-foreground">
                {emp.designation}
              </span>
            ) : null}
          </label>
        )
      })}
    </div>
  )
}

export { FolderKanbanIcon }
