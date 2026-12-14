import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { formatDate, isOverdue, projectCodeClass } from "@/lib/project-utils"
import {
  AlertTriangleIcon,
  CalendarDaysIcon,
  FolderKanbanIcon,
  LayersIcon,
} from "lucide-react"

/* --------------------------------------------------------------------------
 * Campo palette helpers
 * navy #071c46 · deep #061638 · secondary #0b2452
 * teal #00c5b5 · teal-dark #009e91 · bright #19d6c6
 * ------------------------------------------------------------------------ */

const STATUS_STYLES = {
  Completed:
    "border-[#9be9e2] bg-[#e8fbf8] text-[#00796f] dark:border-[#00c5b5]/30 dark:bg-[#00c5b5]/15 dark:text-[#19d6c6]",
  Approved:
    "border-[#9be9e2] bg-[#e8fbf8] text-[#00796f] dark:border-[#00c5b5]/30 dark:bg-[#00c5b5]/15 dark:text-[#19d6c6]",
  "In Progress":
    "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/25 dark:bg-sky-400/10 dark:text-sky-300",
  "On Hold":
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-300",
  "Not Started":
    "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-500/25 dark:bg-slate-400/10 dark:text-slate-300",
  Cancelled:
    "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-300",
  Archived:
    "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-500/25 dark:bg-slate-400/10 dark:text-slate-400",
}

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

export function StatusBadge({ status, className }) {
  const key = status || "Not Started"
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-5 gap-1 rounded-full px-2 text-[10px] font-bold uppercase tracking-wide",
        STATUS_STYLES[key] || STATUS_STYLES["Not Started"],
        className
      )}
    >
      {key}
    </Badge>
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

const PROGRESS_TONES = {
  teal: "bg-gradient-to-r from-[#00c5b5] to-[#19d6c6]",
  navy: "bg-gradient-to-r from-[#071c46] to-[#0b2452]",
  amber: "bg-gradient-to-r from-amber-500 to-orange-400",
  rose: "bg-gradient-to-r from-rose-500 to-rose-400",
  muted: "bg-muted-foreground/50",
}

export function ProgressBar({ value = 0, tone = "teal", className }) {
  const safe = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div
      className={cn(
        "h-1.5 w-full overflow-hidden rounded-full bg-muted",
        className
      )}
      role="progressbar"
      aria-valuenow={safe}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all duration-500",
          PROGRESS_TONES[tone] || PROGRESS_TONES.teal
        )}
        style={{ width: `${safe}%` }}
      />
    </div>
  )
}

const STAT_TONES = {
  teal: "bg-[#e8fbf8] text-[#009e91] dark:bg-[#00c5b5]/15 dark:text-[#19d6c6]",
  navy: "bg-[#eef3fb] text-[#071c46] dark:bg-[#071c46]/40 dark:text-sky-200",
  sky: "bg-sky-50 text-sky-600 dark:bg-sky-400/10 dark:text-sky-300",
  amber: "bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300",
  rose: "bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300",
}

export function StatCard({ icon: Icon, label, value, hint, tone = "teal", className }) {
  return (
    <Card
      className={cn(
        "gap-0 overflow-hidden border-0 py-0 shadow-sm ring-1 ring-border/80",
        className
      )}
    >
      <CardContent className="flex items-center gap-3 px-4 py-3.5">
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            STAT_TONES[tone] || STAT_TONES.teal
          )}
        >
          {Icon ? <Icon className="size-5" /> : <LayersIcon className="size-5" />}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className="text-xl leading-tight font-extrabold text-foreground">
            {value}
          </p>
          {hint ? (
            <p className="truncate text-[10px] font-medium text-muted-foreground">
              {hint}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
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
      {deadline ? formatDate(deadline) : "No deadline"}
    </span>
  )
}

export function MetaRow({ children, className }) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 text-[11px]",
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

export { FolderKanbanIcon }
