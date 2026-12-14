import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangleIcon,
  ArrowUpRightIcon,
  Building2Icon,
  ClockIcon,
  CopyIcon,
  EyeIcon,
  FolderKanbanIcon,
  LayersIcon,
  LayoutGridIcon,
  ListIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  UserRoundIcon,
  UsersIcon,
} from 'lucide-react'
import { toast } from 'sonner'

import { fetchApi } from '../../config/api'
import LoadingSpinner from '../../components/Loader/LoadingSpinner'
import { cn } from 'cn'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  DeveloperMultiSelect,
  EmptyState,
  MetaLabel,
  MetaRow,
  MetaValue,
  PriorityBadge,
  ProjectCode,
  SimpleTextStatus,
} from '@/components/Projects/project-ui'
import {
  formatDate,
  formatDeveloperNames,
  getEffectiveDevelopers,
  getExplicitDevelopers,
  isOverdue,
} from '@/lib/project-utils'

const PRIORITY_OPTIONS = ['ALL', 'Critical', 'High', 'Medium', 'Low']

const SORT_OPTIONS = [
  { value: 'recent', label: 'Newest first' },
  { value: 'deadline', label: 'Deadline' },
  { value: 'name', label: 'Name (A–Z)' },
]

const EMPTY_FORM = {
  name: '',
  description: '',
  client: 'Internal',
  assignedTeam: 'none',
  assignedDevelopers: [],
  priority: 'Medium',
  startDate: '',
  deadline: '',
}

function canCreateProject(user) {
  if (!user) return false
  if (['superadmin', 'superior', 'manager'].includes(user.role)) return true
  const level = user.permissions?.canCreateProjects
  return level === true || level === 'write'
}

function getProjectModules(modules, projectId) {
  return modules.filter((module) => {
    const id = typeof module.project === 'object' ? module.project?._id : module.project
    return String(id || '') === String(projectId || '')
  })
}

function getDisplayStatus(project) {
  return project?.developmentStatus || project?.status || 'Started'
}

async function fetchProjectWorkspace() {
  const [projectRes, teamRes, moduleRes, empRes] = await Promise.all([
    fetchApi('/projects'),
    fetchApi('/teams').catch(() => ({ data: [] })),
    fetchApi('/modules').catch(() => ({ data: [] })),
    fetchApi('/employees?purpose=assign').catch(() => ({ data: [] })),
  ])
  return {
    projects: projectRes.data || [],
    teams: teamRes.data || [],
    modules: moduleRes.data || [],
    employees: empRes.data || [],
  }
}

// ─── Mini status text (replaces progress bar) ─────────────────────────────────
function MiniStatus({ status = "Not Started" }) {
  const lower = String(status).toLowerCase()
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
    <div className="flex items-center gap-2 min-w-0">
      <span className={cn("inline-flex items-center gap-1 text-xs font-semibold text-foreground")}>
        <span className={cn("size-2 shrink-0 rounded-full", dotClass)} />
        <span className="truncate">{status}</span>
      </span>
    </div>
  )
}

// ─── Project Card (compact) ───────────────────────────────────────────────────
function ProjectCard({
  project,
  moduleCount,
  canEdit,
  canDelete,
  onOpen,
  onEdit,
  onCopy,
  onDelete,
}) {
  const displayStatus = getDisplayStatus(project)

  // Determine lead: prefer assignedTeam.teamLead, fall back to first effective developer
  const teamLead = project.assignedTeam?.teamLead
  const leadPerson = teamLead && typeof teamLead === 'object' && teamLead._id
    ? teamLead
    : getEffectiveDevelopers(project)[0] || null

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={() => onOpen(project)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen(project)
        }
      }}
      className="group relative flex cursor-pointer flex-col justify-between overflow-hidden border border-border bg-card gap-0 py-0 transition-all hover:border-[#00c5b5]/60 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00c5b5]"
    >
      <CardHeader className="border-b border-border/60 px-5 pt-4 pb-3.5 gap-2">
        {/* Badges row + dropdown */}
        <div className="flex flex-wrap items-center gap-2">
          <ProjectCode code={project.projectId} />
          <PriorityBadge priority={project.priority} />
          {isOverdue(project.deadline, project.status) ? (
            <Badge
              variant="outline"
              className="h-5 gap-1 rounded-md border-rose-200 bg-rose-50 px-2 text-[10px] font-semibold text-rose-600 dark:border-rose-400/30 dark:bg-rose-400/10 dark:text-rose-300"
            >
              <AlertTriangleIcon className="size-3" /> Overdue
            </Badge>
          ) : null}
          <CardAction onClick={(e) => e.stopPropagation()} className="ml-auto">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="ghost" size="icon-sm" />}
                aria-label="Project actions"
              >
                <MoreHorizontalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => onOpen(project)}>
                    <ArrowUpRightIcon /> View details
                  </DropdownMenuItem>
                  {canEdit ? (
                    <DropdownMenuItem onClick={() => onEdit(project)}>
                      <PencilIcon /> Edit project
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuItem onClick={() => onCopy(project.projectId)}>
                    <CopyIcon /> Copy ID
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                {canDelete ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => onDelete(project)}
                    >
                      <Trash2Icon /> Delete
                    </DropdownMenuItem>
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </CardAction>
        </div>

        <CardTitle className="line-clamp-1 text-base font-bold text-foreground transition-colors group-hover:text-[#009e91] dark:group-hover:text-[#19d6c6]">
          {project.name}
        </CardTitle>
        {project.description ? (
          <CardDescription className="line-clamp-2 text-xs leading-relaxed">
            {project.description}
          </CardDescription>
        ) : null}
      </CardHeader>

      <CardContent className="space-y-3 px-5 py-4">
        <div className="grid grid-cols-2 gap-3 rounded-lg border border-border/60 bg-muted/25 p-3">
          <div className="space-y-1">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Status
            </span>
            <MiniStatus status={displayStatus} />
          </div>

          <div className="space-y-1">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Client
            </span>
            <span className="block truncate text-xs font-semibold text-foreground">
              {project.client || 'Internal'}
            </span>
          </div>

          <div className="space-y-1">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Modules
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <LayersIcon className="size-3.5 text-muted-foreground" />
              {moduleCount} {moduleCount === 1 ? 'module' : 'modules'}
            </span>
          </div>

          <div className="space-y-1">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {project.deadline ? 'Deadline' : 'Started'}
            </span>
            <span className="block truncate text-xs font-semibold text-foreground">
              {project.deadline
                ? formatDate(project.deadline)
                : formatDate(project.startDate)}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-muted-foreground shrink-0">Lead</span>
          {leadPerson ? (
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted border border-border text-[10px] font-bold text-foreground">
                {(leadPerson.name || '?').charAt(0).toUpperCase()}
              </span>
              <span className="truncate font-semibold text-foreground">
                {leadPerson.name}
              </span>
              {leadPerson.role ? (
                <span className="shrink-0 rounded border border-border bg-muted/40 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                  {leadPerson.role}
                </span>
              ) : null}
            </div>
          ) : (
            <span className="text-muted-foreground">Unassigned</span>
          )}
        </div>
      </CardContent>

      <CardFooter className="justify-between gap-2 border-t border-border/60 bg-muted/15 px-5 py-2.5">
        <span className="text-[11px] font-medium text-muted-foreground">
          {project.assignedTeam?.name || 'Project overview'}
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground group-hover:text-[#009e91] dark:group-hover:text-[#19d6c6]">
          View details <ArrowUpRightIcon className="size-3.5" />
        </span>
      </CardFooter>
    </Card>
  )
}

function getMemberStatusEntry(doc, userId) {
  if (!doc || !Array.isArray(doc.memberStatuses) || !userId) return null
  const targetId = String(userId)
  return (
    doc.memberStatuses.find((entry) => {
      if (!entry) return false
      const entryUserId =
        typeof entry.user === 'object' ? entry.user?._id : entry.user
      return String(entryUserId || '') === targetId
    }) || null
  )
}

// ─── Project Detail View (inline, full-width) ─────────────────────────────────
function ProjectDetailView({
  project,
  modules,
  canEdit,
  canDelete,
  onClose,
  onEdit,
  onDelete,
}) {
  const [selectedModule, setSelectedModule] = useState(null)
  const displayStatus = getDisplayStatus(project)
  const projectModules = modules.filter((m) => {
    const id = typeof m.project === 'object' ? m.project?._id : m.project
    return String(id || '') === String(project._id || '')
  })

  // Collect all assigned people from the project, its team, its modules, and memberStatuses
  const devList = useMemo(() => {
    const seen = new Set()
    const list = []
    const addPerson = (person) => {
      if (!person || typeof person !== 'object') return
      const id = String(person._id || '')
      if (!id || seen.has(id)) return
      seen.add(id)
      list.push(person)
    }
    getEffectiveDevelopers(project).forEach(addPerson)
    if (Array.isArray(project.memberStatuses)) {
      project.memberStatuses.forEach((entry) => addPerson(entry?.user))
    }
    projectModules.forEach((m) => {
      getEffectiveDevelopers(m).forEach(addPerson)
      if (Array.isArray(m.memberStatuses)) {
        m.memberStatuses.forEach((entry) => addPerson(entry?.user))
      }
    })
    return list
  }, [project, projectModules])

  const selectedModulePeople = useMemo(() => {
    if (!selectedModule) return []
    const seen = new Set()
    const list = []
    const addPerson = (person) => {
      if (!person || typeof person !== 'object') return
      const id = String(person._id || '')
      if (!id || seen.has(id)) return
      seen.add(id)
      list.push(person)
    }
    getEffectiveDevelopers(selectedModule).forEach(addPerson)
    if (Array.isArray(selectedModule.memberStatuses)) {
      selectedModule.memberStatuses.forEach((entry) => addPerson(entry?.user))
    }
    return list
  }, [selectedModule])

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={onClose}
          className="gap-1.5 shrink-0"
        >
          ← Back to list
        </Button>
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <ProjectCode code={project.projectId} />
          <PriorityBadge priority={project.priority} />
          {isOverdue(project.deadline, project.status) ? (
            <Badge
              variant="outline"
              className="h-5 gap-1 rounded-full border-rose-200 bg-rose-50 px-2 text-[10px] font-bold text-rose-600 dark:border-rose-400/30 dark:bg-rose-400/10 dark:text-rose-300"
            >
              <AlertTriangleIcon className="size-3" /> Overdue
            </Badge>
          ) : null}
          <h2 className="text-xl font-bold text-foreground truncate">{project.name}</h2>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {canEdit ? (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => onEdit(project)}
            >
              <PencilIcon className="size-3.5" /> Edit
            </Button>
          ) : null}
          {canDelete ? (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-400/25 dark:text-rose-300 dark:hover:bg-rose-400/10"
              onClick={() => onDelete(project)}
            >
              <Trash2Icon className="size-3.5" /> Delete
            </Button>
          ) : null}
        </div>
      </div>

      {/* Two-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Left col */}
        <div className="lg:col-span-2 space-y-5">

          {/* Status section */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <div className="flex items-center gap-2 min-w-0">
              <MiniStatus status={displayStatus} />
            </div>
          </div>

          {/* People & Progress table */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border/60">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                People &amp; Progress
              </h3>
            </div>
            {devList.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                No people assigned to this project.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-muted/40">
                      <th className="text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Person</th>
                      <th className="text-left px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Role</th>
                      <th className="text-left px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Project Status</th>
                      <th className="text-left px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Modules</th>
                    </tr>
                  </thead>
                  <tbody>
                    {devList.map((person) => {
                      const personId = String(person._id || '')
                      const projStatusEntry = getMemberStatusEntry(project, personId)
                      const personModules = projectModules.filter((m) => {
                        const mDevs = getEffectiveDevelopers(m)
                        const hasMemberStatus = Boolean(getMemberStatusEntry(m, personId))
                        return (
                          hasMemberStatus ||
                          mDevs.some((d) => String(d._id || '') === personId)
                        )
                      })

                      return (
                        <tr key={person._id} className="hover:bg-muted/30 border-b border-border/50 align-top">
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2">
                              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted border border-border text-[10px] font-bold text-foreground">
                                {(person.name || '?').charAt(0).toUpperCase()}
                              </span>
                              <span className="font-semibold text-foreground truncate">{person.name}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            {person.role || person.designation ? (
                              <span className="rounded-md border border-border bg-muted/40 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                                {person.role || person.designation}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">Member</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            {projStatusEntry ? (
                              <SimpleTextStatus status={projStatusEntry.status} />
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            {personModules.length === 0 ? (
                              <span className="text-muted-foreground">—</span>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {personModules.map((mod) => {
                                  const modEntry = getMemberStatusEntry(mod, personId)
                                  return (
                                    <button
                                      key={mod._id}
                                      type="button"
                                      onClick={() => setSelectedModule(mod)}
                                      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/30 px-2 py-0.5 text-[11px] hover:border-[#00c5b5]/60 hover:bg-muted/60 transition-colors cursor-pointer"
                                    >
                                      <span className="font-semibold text-foreground truncate max-w-[140px]">
                                        {mod.name}
                                      </span>
                                      {modEntry ? (
                                        <span className="text-[10px] font-bold text-[#009e91] dark:text-[#19d6c6]">
                                          • {modEntry.status}
                                        </span>
                                      ) : null}
                                    </button>
                                  )
                                })}
                              </div>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Modules table */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border/60">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Modules ({projectModules.length})
              </h3>
            </div>
            {projectModules.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                No modules added to this project yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-muted/40">
                      <th className="text-left px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Code</th>
                      <th className="text-left px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Module name</th>
                      <th className="text-left px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Team</th>
                      <th className="text-left px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Status</th>
                      <th className="text-right px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">View</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projectModules.map((module) => (
                      <tr
                        key={module._id}
                        onClick={() => setSelectedModule(module)}
                        className="hover:bg-muted/30 border-b border-border/50 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-2.5">
                          <ProjectCode code={module.moduleId} />
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-foreground max-w-[200px]">
                          <span className="truncate block">{module.name}</span>
                        </td>
                        <td className="px-3 py-2.5 text-muted-foreground truncate max-w-[140px]">
                          {module.assignedTeam?.name || formatDeveloperNames(module, 1) || '—'}
                        </td>
                        <td className="px-3 py-2.5">
                          <SimpleTextStatus status={module.developmentStatus || module.status || 'Started'} />
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            className="gap-1 text-xs font-semibold text-[#009e91] dark:text-[#19d6c6]"
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedModule(module)
                            }}
                          >
                            <EyeIcon className="size-3.5" /> View
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right col */}
        <div className="lg:col-span-1 space-y-4">
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            {project.description ? (
              <p className="text-xs text-muted-foreground leading-relaxed border-b border-border/60 pb-3">
                {project.description}
              </p>
            ) : null}

            <MetaRow>
              <MetaLabel>Status</MetaLabel>
              <SimpleTextStatus status={displayStatus} />
            </MetaRow>
            <MetaRow>
              <MetaLabel>
                <UsersIcon className="size-3.5" /> Team
              </MetaLabel>
              <MetaValue>{project.assignedTeam?.name || 'Unassigned'}</MetaValue>
            </MetaRow>
            <MetaRow>
              <MetaLabel>
                <Building2Icon className="size-3.5" /> Client
              </MetaLabel>
              <MetaValue>{project.client || 'Internal'}</MetaValue>
            </MetaRow>
            <MetaRow>
              <MetaLabel>
                <ClockIcon className="size-3.5" /> Start date
              </MetaLabel>
              <MetaValue>{formatDate(project.startDate)}</MetaValue>
            </MetaRow>
            {project.deadline ? (
              <MetaRow>
                <MetaLabel>
                  <ClockIcon className="size-3.5" /> Deadline
                </MetaLabel>
                <MetaValue
                  className={
                    isOverdue(project.deadline, project.status)
                      ? 'text-rose-600 dark:text-rose-400'
                      : ''
                  }
                >
                  {formatDate(project.deadline)}
                </MetaValue>
              </MetaRow>
            ) : null}
            {project.createdBy ? (
              <MetaRow>
                <MetaLabel>
                  <UserRoundIcon className="size-3.5" /> Created by
                </MetaLabel>
                <MetaValue>
                  {typeof project.createdBy === 'object'
                    ? project.createdBy.name || '—'
                    : project.createdBy}
                </MetaValue>
              </MetaRow>
            ) : null}

            <p className="border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
              Status can be updated only from Work Updates by assigned project members.
            </p>
          </div>
        </div>
      </div>

      {/* Module Detail Modal */}
      <Dialog
        open={Boolean(selectedModule)}
        onOpenChange={(open) => {
          if (!open) setSelectedModule(null)
        }}
      >
        <DialogContent className="sm:max-w-xl">
          {selectedModule ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <ProjectCode code={selectedModule.moduleId} />
                  <SimpleTextStatus
                    status={selectedModule.developmentStatus || selectedModule.status || 'Started'}
                  />
                </div>
                <DialogTitle className="text-lg font-bold text-foreground">
                  {selectedModule.name}
                </DialogTitle>
                {selectedModule.description ? (
                  <DialogDescription className="text-xs leading-relaxed">
                    {selectedModule.description}
                  </DialogDescription>
                ) : null}
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/25 p-3 text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                      Team
                    </span>
                    <span className="font-semibold text-foreground">
                      {selectedModule.assignedTeam?.name || 'Unassigned'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                      Target Date
                    </span>
                    <span className="font-semibold text-foreground">
                      {selectedModule.expectedCompletionDate
                        ? formatDate(selectedModule.expectedCompletionDate)
                        : '—'}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-border overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-border/60 bg-muted/30">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Employee Module Statuses
                    </h4>
                  </div>
                  {selectedModulePeople.length === 0 ? (
                    <div className="px-4 py-5 text-center text-xs text-muted-foreground">
                      No people assigned to this module yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-muted/20 border-b border-border/50">
                            <th className="text-left px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                              Person
                            </th>
                            <th className="text-left px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                              Role
                            </th>
                            <th className="text-left px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                              Status Put
                            </th>
                            <th className="text-right px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                              Updated
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedModulePeople.map((person) => {
                            const entry = getMemberStatusEntry(selectedModule, person._id)
                            return (
                              <tr key={person._id} className="border-b border-border/40 last:border-0">
                                <td className="px-4 py-2.5 font-semibold text-foreground">
                                  {person.name}
                                </td>
                                <td className="px-3 py-2.5 text-muted-foreground uppercase text-[10px] font-semibold">
                                  {person.role || person.designation || 'Member'}
                                </td>
                                <td className="px-3 py-2.5">
                                  {entry ? (
                                    <SimpleTextStatus status={entry.status} />
                                  ) : (
                                    <span className="text-muted-foreground">—</span>
                                  )}
                                </td>
                                <td className="px-4 py-2.5 text-right text-muted-foreground">
                                  {entry?.updatedAt ? formatDate(entry.updatedAt) : '—'}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ProjectForm({ initialProject, teams, employees, onCancel, onSaved }) {
  const isEdit = Boolean(initialProject)

  const [formData, setFormData] = useState(() =>
    initialProject
      ? {
          name: initialProject.name || '',
          description: initialProject.description || '',
          client: initialProject.client || 'Internal',
          assignedTeam: initialProject.assignedTeam?._id || 'none',
          assignedDevelopers: getExplicitDevelopers(initialProject).map((d) =>
            String(d._id)
          ),
          priority: initialProject.priority || 'Medium',
          startDate: initialProject.startDate
            ? new Date(initialProject.startDate).toISOString().slice(0, 10)
            : '',
          deadline: initialProject.deadline
            ? new Date(initialProject.deadline).toISOString().slice(0, 10)
            : '',
        }
      : EMPTY_FORM
  )

  const [submitting, setSubmitting] = useState(false)

  const update = (patch) => setFormData((prev) => ({ ...prev, ...patch }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!formData.name.trim()) {
      toast.error('Project name is required')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        client: formData.client.trim() || 'Internal',
        assignedTeam: formData.assignedTeam === 'none' ? '' : formData.assignedTeam,
        assignedDevelopers: formData.assignedDevelopers,
        assignedDeveloper: formData.assignedDevelopers[0] || '',
        priority: formData.priority,
        startDate: formData.startDate || undefined,
        deadline: formData.deadline || undefined,
      }

      if (isEdit) {
        await fetchApi(`/projects/${initialProject._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        toast.success('Project updated', { description: payload.name })
      } else {
        await fetchApi('/projects', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        toast.success('Project created', { description: payload.name })
      }
      onSaved()
    } catch (err) {
      toast.error(isEdit ? 'Could not update project' : 'Could not create project', {
        description: err.message,
      })
    } finally {
      setSubmitting(false)
    }
  }

  const teamLabel = (value) => {
    if (!value || value === 'none') return 'Unassigned'
    return teams.find((team) => team._id === value)?.name || 'Select team'
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="project-name">Project name</Label>
        <Input
          id="project-name"
          required
          value={formData.name}
          onChange={(event) => update({ name: event.target.value })}
          placeholder="e.g. Enterprise Cloud Platform"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="project-description">Description</Label>
        <Textarea
          id="project-description"
          value={formData.description}
          onChange={(event) => update({ description: event.target.value })}
          placeholder="Brief scope or summary (optional)"
          rows={2}
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label>Assigned developer(s)</Label>
          <span className="text-[11px] font-medium text-muted-foreground">
            {formData.assignedDevelopers.length} selected
          </span>
        </div>
        <DeveloperMultiSelect
          employees={employees}
          selectedIds={formData.assignedDevelopers}
          onChange={(nextIds) => update({ assignedDevelopers: nextIds })}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Assigned team</Label>
          <Select
            value={formData.assignedTeam}
            onValueChange={(value) => update({ assignedTeam: value || 'none' })}
          >
            <SelectTrigger className="w-full">
              <SelectValue>{(value) => teamLabel(value)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Unassigned</SelectItem>
              {teams.map((team) => (
                <SelectItem key={team._id} value={team._id}>
                  {team.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Priority</Label>
          <Select
            value={formData.priority}
            onValueChange={(value) => update({ priority: value || 'Medium' })}
          >
            <SelectTrigger className="w-full">
              <SelectValue>{(value) => value || 'Medium'}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {['Low', 'Medium', 'High', 'Critical'].map((priority) => (
                <SelectItem key={priority} value={priority}>
                  {priority}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="project-client">Client / department</Label>
          <Input
            id="project-client"
            value={formData.client}
            onChange={(event) => update({ client: event.target.value })}
            placeholder="Internal"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="project-deadline">Deadline</Label>
          <Input
            id="project-deadline"
            type="date"
            value={formData.deadline}
            onChange={(event) => update({ deadline: event.target.value })}
          />
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={submitting}
          className="bg-[#00c5b5] text-[#061638] font-bold hover:bg-[#009e91] hover:text-white"
        >
          {submitting
            ? isEdit
              ? 'Saving…'
              : 'Creating…'
            : isEdit
              ? 'Save changes'
              : 'Create project'}
        </Button>
      </DialogFooter>
    </form>
  )
}

function ProjectFormDialog({ open, project, onOpenChange, teams, employees, onSaved }) {
  const isEdit = Boolean(project)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit project' : 'Create new project'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update assignment, priority, or deadline. Status updates happen in Work Updates.'
              : 'Set up the project and assign developers or a team.'}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <ProjectForm
            key={project?._id || 'new'}
            initialProject={project}
            teams={teams}
            employees={employees}
            onCancel={() => onOpenChange(false)}
            onSaved={() => {
              onOpenChange(false)
              onSaved()
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function DeleteProjectDialog({ project, onClose, onDeleted }) {
  const [submitting, setSubmitting] = useState(false)

  const handleDelete = async () => {
    if (!project) return
    setSubmitting(true)
    try {
      await fetchApi(`/projects/${project._id}`, { method: 'DELETE' })
      toast.success('Project deleted', { description: project.name })
      onClose()
      onDeleted()
    } catch (err) {
      toast.error('Could not delete project', { description: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={Boolean(project)} onOpenChange={(next) => (!next ? onClose() : null)}>
      <DialogContent className="max-w-md">
        {project ? (
          <>
            <DialogHeader>
              <DialogTitle>Delete this project?</DialogTitle>
              <DialogDescription>
                <strong className="text-foreground">{project.name}</strong> and its modules will be
                permanently deleted.
              </DialogDescription>
            </DialogHeader>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={submitting}
                onClick={handleDelete}
                className="bg-rose-600 font-bold text-white hover:bg-rose-500"
              >
                {submitting ? 'Deleting…' : 'Delete project'}
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

export default function ProjectManagement({ currentUser }) {
  const [projects, setProjects] = useState([])
  const [teams, setTeams] = useState([])
  const [modules, setModules] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingProject, setEditingProject] = useState(null)
  const [detailProject, setDetailProject] = useState(null)
  const [deletingProject, setDeletingProject] = useState(null)
  const [search, setSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState('recent')
  const [viewMode, setViewMode] = useState('grid')

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const data = await fetchProjectWorkspace()
      setProjects(data.projects)
      setTeams(data.teams)
      setModules(data.modules)
      setEmployees(data.employees)
    } catch (err) {
      setError(err.message || 'Failed to load projects')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    fetchProjectWorkspace()
      .then((data) => {
        if (cancelled) return
        setProjects(data.projects)
        setTeams(data.teams)
        setModules(data.modules)
        setEmployees(data.employees)

        const pendingProjectId = sessionStorage.getItem('pydahsoft_open_project_id')
        if (pendingProjectId) {
          sessionStorage.removeItem('pydahsoft_open_project_id')
          const match = data.projects.find((p) => String(p._id) === String(pendingProjectId))
          if (match) setDetailProject(match)
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load projects')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    const handleOpenModal = () => setShowCreateModal(true)
    const handleOpenProjectDetail = (event) => {
      const targetId = event?.detail
      if (!targetId) return
      sessionStorage.removeItem('pydahsoft_open_project_id')
      setProjects((prev) => {
        const match = prev.find((p) => String(p._id) === String(targetId))
        if (match) setDetailProject(match)
        return prev
      })
    }
    window.addEventListener('open-create-project-modal', handleOpenModal)
    window.addEventListener('open-project-detail', handleOpenProjectDetail)
    return () => {
      cancelled = true
      window.removeEventListener('open-create-project-modal', handleOpenModal)
      window.removeEventListener('open-project-detail', handleOpenProjectDetail)
    }
  }, [])

  const canManage = canCreateProject(currentUser)
  const isSuperAdmin = currentUser?.role === 'superadmin'

  const filteredProjects = useMemo(() => {
    const needle = search.trim().toLowerCase()
    const list = projects.filter((project) => {
      if (priorityFilter !== 'ALL' && project.priority !== priorityFilter) return false
      if (!needle) return true
      return [
        project.name,
        project.projectId,
        project.client,
        project.description,
        project.assignedTeam?.name,
        ...getEffectiveDevelopers(project).map((d) => d.name),
        project.developmentStatus,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle))
    })

    const sorted = [...list]
    if (sortBy === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name))
    else if (sortBy === 'deadline') {
      sorted.sort(
        (a, b) =>
          new Date(a.deadline || 8640000000000000) -
          new Date(b.deadline || 8640000000000000)
      )
    } else {
      sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    }
    return sorted
  }, [projects, search, priorityFilter, sortBy])

  const hasFilters = Boolean(search.trim()) || priorityFilter !== 'ALL'

  const resetFilters = () => {
    setSearch('')
    setPriorityFilter('ALL')
  }

  const handleCopyId = async (projectId) => {
    if (!projectId) return
    try {
      await navigator.clipboard.writeText(projectId)
      toast.success('Project ID copied', { description: projectId })
    } catch {
      toast.error('Could not copy project ID')
    }
  }

  const liveDetailProject = detailProject
    ? projects.find((p) => p._id === detailProject._id) || detailProject
    : null

  return (
    <div className="space-y-4">
      {/* Toolbar — always visible */}
      <Card className="border-0 py-0 ring-1 ring-border/80">
        <CardContent className="flex flex-col gap-2.5 px-3 py-3 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search projects, IDs, developer or status…"
              className="pl-8"
              aria-label="Search projects"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={priorityFilter}
              onValueChange={(value) => setPriorityFilter(value || 'ALL')}
            >
              <SelectTrigger className="min-w-[130px] flex-1 sm:flex-none sm:w-[135px]">
                <SelectValue>
                  {(value) => (value === 'ALL' ? 'All priorities' : value)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {PRIORITY_OPTIONS.map((priority) => (
                  <SelectItem key={priority} value={priority}>
                    {priority === 'ALL' ? 'All priorities' : priority}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={(value) => setSortBy(value || 'recent')}>
              <SelectTrigger className="min-w-[130px] flex-1 sm:flex-none sm:w-[140px]">
                <SelectValue>
                  {(value) =>
                    SORT_OPTIONS.find((option) => option.value === value)?.label || 'Sort'
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center gap-1 rounded-lg border border-border p-0.5">
              <Button
                variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                size="icon-sm"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
              >
                <LayoutGridIcon />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                size="icon-sm"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
              >
                <ListIcon />
              </Button>
            </div>

            {canManage ? (
              <Button
                onClick={() => setShowCreateModal(true)}
                className="gap-1.5 bg-[#00c5b5] font-bold text-[#061638] hover:bg-[#19d6c6] hover:text-[#061638]"
              >
                <PlusIcon className="size-4" /> New project
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {error ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-xs font-semibold text-destructive">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={() => loadData()}>
            Retry
          </Button>
        </div>
      ) : null}

      {/* Detail view replaces the list */}
      {liveDetailProject ? (
        <ProjectDetailView
          project={liveDetailProject}
          modules={modules}
          employees={employees}
          canEdit={canManage}
          canDelete={isSuperAdmin}
          onClose={() => setDetailProject(null)}
          onEdit={(project) => {
            setDetailProject(null)
            setEditingProject(project)
          }}
          onDelete={(project) => {
            setDetailProject(null)
            setDeletingProject(project)
          }}
        />
      ) : loading ? (
        <LoadingSpinner message="Loading projects…" />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={FolderKanbanIcon}
          title={hasFilters ? 'No projects match these filters' : 'No projects yet'}
          description={
            hasFilters
              ? 'Try a different search term or clear the priority filter.'
              : canManage
                ? 'Create your first project to begin tracking modules and development stages.'
                : 'Projects assigned to you or your team will appear here.'
          }
          action={
            hasFilters ? (
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : canManage ? (
              <Button
                size="sm"
                className="gap-1.5 bg-[#00c5b5] font-bold text-[#061638] hover:bg-[#009e91] hover:text-white"
                onClick={() => setShowCreateModal(true)}
              >
                <PlusIcon className="size-3.5" /> Create project
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <p className="text-xs font-medium text-muted-foreground">
              Showing <span className="font-semibold text-foreground">{filteredProjects.length}</span> of{' '}
              {projects.length} projects
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#009e91] hover:underline dark:text-[#19d6c6]"
              >
                Reset filters
              </button>
            ) : null}
          </div>

          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredProjects.map((project) => (
                <ProjectCard
                  key={project._id}
                  project={project}
                  moduleCount={getProjectModules(modules, project._id).length}
                  canEdit={canManage}
                  canDelete={isSuperAdmin}
                  onOpen={setDetailProject}
                  onEdit={setEditingProject}
                  onCopy={handleCopyId}
                  onDelete={setDeletingProject}
                />
              ))}
            </div>
          ) : (
            <Card className="border-0 py-0 ring-1 ring-border/80">
              <CardContent className="divide-y divide-border/70 p-0">
                {filteredProjects.map((project) => {
                  const moduleCount = getProjectModules(modules, project._id).length
                  const displayStatus = getDisplayStatus(project)
                  return (
                    <div
                      key={project._id}
                      className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <button
                        type="button"
                        onClick={() => setDetailProject(project)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <ProjectCode code={project.projectId} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-foreground">
                            {project.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {formatDeveloperNames(project, 2)} · {moduleCount}{' '}
                            {moduleCount === 1 ? 'module' : 'modules'}
                          </p>
                        </div>
                      </button>

                      <div className="flex flex-wrap items-center gap-3 sm:shrink-0">
                        <SimpleTextStatus status={displayStatus} />
                        <PriorityBadge priority={project.priority} />
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <DeleteProjectDialog
        project={deletingProject}
        onClose={() => setDeletingProject(null)}
        onDeleted={() => loadData({ silent: true })}
      />

      <ProjectFormDialog
        open={showCreateModal}
        project={null}
        onOpenChange={setShowCreateModal}
        teams={teams}
        employees={employees}
        onSaved={() => loadData({ silent: true })}
      />

      <ProjectFormDialog
        open={Boolean(editingProject)}
        project={editingProject}
        onOpenChange={(next) => (!next ? setEditingProject(null) : null)}
        teams={teams}
        employees={employees}
        onSaved={() => loadData({ silent: true })}
      />
    </div>
  )
}
