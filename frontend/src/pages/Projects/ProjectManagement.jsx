import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangleIcon,
  ArrowUpRightIcon,
  Building2Icon,
  CheckCircle2Icon,
  ClockIcon,
  CopyIcon,
  FolderKanbanIcon,
  LayersIcon,
  LayoutGridIcon,
  ListIcon,
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
  SparklesIcon,
  Trash2Icon,
  TrendingUpIcon,
  UsersIcon,
} from 'lucide-react'
import { toast } from 'sonner'

import { fetchApi } from '../../config/api'
import LoadingSpinner from '../../components/Loader/LoadingSpinner'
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
  DropdownMenuItem,
  DropdownMenuGroup,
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import {
  DeadlineMeta,
  EmptyState,
  MetaLabel,
  MetaRow,
  MetaValue,
  PriorityBadge,
  ProgressBar,
  ProjectCode,
  StatCard,
  StatusBadge,
} from '@/components/Projects/project-ui'
import { formatDate, isOverdue } from '@/lib/project-utils'

const STATUS_OPTIONS = ['ALL', 'Not Started', 'In Progress', 'On Hold', 'Completed', 'Cancelled']
const PRIORITY_OPTIONS = ['ALL', 'Critical', 'High', 'Medium', 'Low']

const SORT_OPTIONS = [
  { value: 'recent', label: 'Newest first' },
  { value: 'progress', label: 'Progress' },
  { value: 'deadline', label: 'Deadline' },
  { value: 'name', label: 'Name (A–Z)' },
]

const EMPTY_FORM = {
  name: '',
  description: '',
  client: 'Internal',
  assignedTeam: 'none',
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

function ProjectCard({ project, moduleCount, canDelete, onOpen, onCopy, onDelete }) {
  return (
    <Card className="group relative overflow-hidden border-0 gap-0 py-0 shadow-sm ring-1 ring-border/80 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:ring-[#00c5b5]/40">
      <div className="h-1 w-full bg-gradient-to-r from-[#00c5b5] via-[#19d6c6] to-[#071c46]" />
      <CardHeader className="border-b border-border/60 px-4 pt-3 pb-3">
        <div className="flex items-center gap-2">
          <ProjectCode code={project.projectId} />
          <StatusBadge status={project.status} />
          {isOverdue(project.deadline, project.status) ? (
            <Badge
              variant="outline"
              className="h-5 gap-1 rounded-full border-rose-200 bg-rose-50 px-2 text-[10px] font-bold text-rose-600 dark:border-rose-400/30 dark:bg-rose-400/10 dark:text-rose-300"
            >
              <AlertTriangleIcon className="size-3" /> Overdue
            </Badge>
          ) : null}
        </div>

        <CardTitle className="mt-2 line-clamp-1 text-[15px] font-bold text-foreground">
          {project.name}
        </CardTitle>
        <CardDescription className="line-clamp-2 min-h-8 text-xs leading-relaxed">
          {project.description || 'No description added for this project yet.'}
        </CardDescription>

        <CardAction>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" size="icon-sm" />}
              aria-label="Project actions"
            >
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Project</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => onOpen(project)}>
                  <ArrowUpRightIcon /> View details
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onCopy(project.projectId)}>
                <CopyIcon /> Copy project ID
              </DropdownMenuItem>
              {canDelete ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => onDelete(project)}
                  >
                    <Trash2Icon /> Delete project
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-3 px-4 py-3">
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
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
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Progress roll-up
            </span>
            <span className="text-xs font-extrabold text-[#009e91] dark:text-[#19d6c6]">
              {project.progress || 0}%
            </span>
          </div>
          <ProgressBar value={project.progress} />
        </div>
      </CardContent>

      <CardFooter className="flex-wrap justify-between gap-2 border-t border-border/60 bg-muted/30 px-4 py-2.5">
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1 font-semibold">
            <LayersIcon className="size-3.5" />
            {moduleCount} {moduleCount === 1 ? 'module' : 'modules'}
          </span>
          <DeadlineMeta deadline={project.deadline} status={project.status} />
        </div>
        <div className="flex items-center gap-2">
          <PriorityBadge priority={project.priority} />
          <Button
            variant="outline"
            size="sm"
            className="h-7 gap-1 text-[11px] font-bold"
            onClick={() => onOpen(project)}
          >
            View <ArrowUpRightIcon className="size-3.5" />
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}

function ProjectDetailSheet({ project, modules, canDelete, onClose, onDelete }) {
  const open = Boolean(project)
  const moduleProgress = modules.length
    ? Math.round(
        modules.reduce((sum, module) => sum + (module.progress || 0), 0) / modules.length
      )
    : 0

  return (
    <Sheet open={open} onOpenChange={(next) => (!next ? onClose() : null)}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-lg">
        {project ? (
          <>
            <div className="relative overflow-hidden bg-gradient-to-br from-[#071c46] via-[#0b2452] to-[#061638] px-5 pt-6 pb-5 text-white">
              <div className="pointer-events-none absolute -top-10 -right-8 size-32 rounded-full bg-[#00c5b5]/25 blur-2xl" />
              <SheetHeader className="relative gap-2 p-0">
                <div className="flex flex-wrap items-center gap-2">
                  <ProjectCode code={project.projectId} />
                  <StatusBadge status={project.status} />
                  <PriorityBadge priority={project.priority} />
                </div>
                <SheetTitle className="mt-1 text-xl font-bold text-white">
                  {project.name}
                </SheetTitle>
                <SheetDescription className="text-xs leading-relaxed text-slate-300">
                  {project.description || 'No description added for this project yet.'}
                </SheetDescription>
              </SheetHeader>
            </div>

            <div className="space-y-5 p-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-card p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Project progress
                  </p>
                  <p className="mt-0.5 text-2xl font-extrabold text-[#009e91] dark:text-[#19d6c6]">
                    {project.progress || 0}%
                  </p>
                  <ProgressBar value={project.progress} className="mt-2" />
                </div>
                <div className="rounded-xl border border-border bg-card p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Module average
                  </p>
                  <p className="mt-0.5 text-2xl font-extrabold text-foreground">
                    {moduleProgress}%
                  </p>
                  <ProgressBar value={moduleProgress} tone="navy" className="mt-2" />
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-border bg-card p-4">
                <MetaRow>
                  <MetaLabel>
                    <UsersIcon className="size-3.5" /> Assigned team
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
                    <LayersIcon className="size-3.5" /> Modules
                  </MetaLabel>
                  <MetaValue>{modules.length}</MetaValue>
                </MetaRow>
                <MetaRow>
                  <MetaLabel>
                    <ClockIcon className="size-3.5" /> Start date
                  </MetaLabel>
                  <MetaValue>{formatDate(project.startDate)}</MetaValue>
                </MetaRow>
                <MetaRow>
                  <MetaLabel>
                    <ClockIcon className="size-3.5" /> Deadline
                  </MetaLabel>
                  <MetaValue
                    className={isOverdue(project.deadline, project.status) ? 'text-rose-600 dark:text-rose-400' : ''}
                  >
                    {formatDate(project.deadline)}
                  </MetaValue>
                </MetaRow>
                <MetaRow>
                  <MetaLabel>
                    <SparklesIcon className="size-3.5" /> Created by
                  </MetaLabel>
                  <MetaValue>{project.createdBy?.name || '—'}</MetaValue>
                </MetaRow>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Modules
                  </h4>
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    {modules.length} total
                  </span>
                </div>

                {modules.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground">
                    No modules have been added to this project yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {modules.map((module) => (
                      <div
                        key={module._id}
                        className="space-y-2 rounded-xl border border-border bg-card p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <ProjectCode code={module.moduleId} />
                              <StatusBadge status={module.status} />
                            </div>
                            <p className="mt-1 truncate text-xs font-bold text-foreground">
                              {module.name}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs font-extrabold text-[#009e91] dark:text-[#19d6c6]">
                            {module.progress || 0}%
                          </span>
                        </div>
                        <ProgressBar value={module.progress} />
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                          <span className="truncate">
                            {module.assignedTeam?.name || 'No team assigned'}
                          </span>
                          <span>{module.estimatedHours || 0}h est.</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {canDelete ? (
                <div className="border-t border-border/70 pt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-1.5 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-400/25 dark:text-rose-300 dark:hover:bg-rose-400/10"
                    onClick={() => onDelete(project)}
                  >
                    <Trash2Icon className="size-3.5" /> Delete project
                  </Button>
                </div>
              ) : null}
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}

function CreateProjectForm({ teams, onCancel, onCreated }) {
  const [formData, setFormData] = useState(EMPTY_FORM)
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
        priority: formData.priority,
        startDate: formData.startDate || undefined,
        deadline: formData.deadline || undefined,
      }
      await fetchApi('/projects', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      toast.success('Project created', { description: payload.name })
      onCreated()
    } catch (err) {
      toast.error('Could not create project', { description: err.message })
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
          placeholder="What is this project delivering?"
          rows={3}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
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
          <Label htmlFor="project-start">Start date</Label>
          <Input
            id="project-start"
            type="date"
            value={formData.startDate}
            onChange={(event) => update({ startDate: event.target.value })}
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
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
          {submitting ? 'Creating…' : 'Create project'}
        </Button>
      </DialogFooter>
    </form>
  )
}

function CreateProjectDialog({ open, onOpenChange, teams, onCreated }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create new project</DialogTitle>
          <DialogDescription>
            Assign a team, then break it into modules and tasks.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <CreateProjectForm
            teams={teams}
            onCancel={() => onOpenChange(false)}
            onCreated={() => {
              onOpenChange(false)
              onCreated()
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

            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11px] font-medium text-rose-700 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-300">
              <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" />
              Only a super admin can delete projects. This cannot be undone.
            </div>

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

async function fetchProjectWorkspace() {
  const [projectRes, teamRes, moduleRes] = await Promise.all([
    fetchApi('/projects'),
    fetchApi('/teams').catch(() => ({ data: [] })),
    fetchApi('/modules').catch(() => ({ data: [] })),
  ])
  return {
    projects: projectRes.data || [],
    teams: teamRes.data || [],
    modules: moduleRes.data || [],
  }
}

export default function ProjectManagement({ currentUser }) {
  const [projects, setProjects] = useState([])
  const [teams, setTeams] = useState([])
  const [modules, setModules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [detailProject, setDetailProject] = useState(null)
  const [deletingProject, setDeletingProject] = useState(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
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
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load projects')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    const handleOpenModal = () => setShowModal(true)
    window.addEventListener('open-create-project-modal', handleOpenModal)
    return () => {
      cancelled = true
      window.removeEventListener('open-create-project-modal', handleOpenModal)
    }
  }, [])

  const canManage = canCreateProject(currentUser)
  const isSuperAdmin = currentUser?.role === 'superadmin'

  const stats = useMemo(() => {
    const active = projects.filter((project) => project.status === 'In Progress').length
    const completed = projects.filter((project) => project.status === 'Completed').length
    const atRisk = projects.filter((project) => isOverdue(project.deadline, project.status)).length
    const avgProgress = projects.length
      ? Math.round(
          projects.reduce((sum, project) => sum + (project.progress || 0), 0) / projects.length
        )
      : 0
    return { active, completed, atRisk, avgProgress }
  }, [projects])

  const filteredProjects = useMemo(() => {
    const needle = search.trim().toLowerCase()
    const list = projects.filter((project) => {
      if (statusFilter !== 'ALL' && project.status !== statusFilter) return false
      if (priorityFilter !== 'ALL' && project.priority !== priorityFilter) return false
      if (!needle) return true
      return [project.name, project.projectId, project.client, project.description, project.assignedTeam?.name]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle))
    })

    const sorted = [...list]
    if (sortBy === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name))
    else if (sortBy === 'progress') sorted.sort((a, b) => (b.progress || 0) - (a.progress || 0))
    else if (sortBy === 'deadline') {
      sorted.sort((a, b) => new Date(a.deadline || 8640000000000000) - new Date(b.deadline || 8640000000000000))
    } else {
      sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    }
    return sorted
  }, [projects, search, statusFilter, priorityFilter, sortBy])

  const hasFilters = Boolean(search.trim()) || statusFilter !== 'ALL' || priorityFilter !== 'ALL'

  const resetFilters = () => {
    setSearch('')
    setStatusFilter('ALL')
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

  const detailModules = detailProject
    ? getProjectModules(modules, detailProject._id)
    : []

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Page hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#071c46] via-[#0b2452] to-[#061638] px-5 py-5 text-white shadow-lg shadow-[#071c46]/20 sm:px-6 sm:py-6">
        <div className="pointer-events-none absolute -top-16 -right-10 size-52 rounded-full bg-[#00c5b5]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 size-44 rounded-full bg-[#19d6c6]/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#19d6c6]">
              <SparklesIcon className="size-3.5" /> Project lifecycle
            </p>
            <h2 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
              Projects &amp; Modules
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1">
                <FolderKanbanIcon className="size-3.5 text-[#19d6c6]" />
                {projects.length} projects
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1">
                <LayersIcon className="size-3.5 text-[#19d6c6]" />
                {modules.length} modules
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1">
                <TrendingUpIcon className="size-3.5 text-[#19d6c6]" />
                {stats.avgProgress}% avg progress
              </span>
            </div>
          </div>

          {canManage ? (
            <Button
              onClick={() => setShowModal(true)}
              className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 bg-[#00c5b5] font-bold text-[#061638] shadow-md shadow-[#00c5b5]/25 hover:bg-[#19d6c6] hover:text-[#061638] sm:w-auto"
            >
              <PlusIcon className="size-4" /> New project
            </Button>
          ) : null}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        <StatCard
          icon={FolderKanbanIcon}
          label="Total projects"
          value={projects.length}
          hint={`${stats.avgProgress}% average progress`}
          tone="teal"
        />
        <StatCard
          icon={ClockIcon}
          label="In progress"
          value={stats.active}
          hint="Currently being delivered"
          tone="sky"
        />
        <StatCard
          icon={CheckCircle2Icon}
          label="Completed"
          value={stats.completed}
          hint="Fully rolled up"
          tone="navy"
        />
        <StatCard
          icon={AlertTriangleIcon}
          label="At risk"
          value={stats.atRisk}
          hint="Past deadline, still open"
          tone={stats.atRisk > 0 ? 'rose' : 'amber'}
        />
      </div>

      {/* Toolbar */}
      <Card className="border-0 py-0 shadow-sm ring-1 ring-border/80">
        <CardContent className="flex flex-col gap-2.5 px-3 py-3 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, ID, client or team…"
              className="pl-8"
              aria-label="Search projects"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value || 'ALL')}>
              <SelectTrigger className="min-w-[130px] flex-1 sm:flex-none sm:w-[145px]">
                <SelectValue>
                  {(value) => (value === 'ALL' ? 'All statuses' : value)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status === 'ALL' ? 'All statuses' : status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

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
                  {(value) => SORT_OPTIONS.find((option) => option.value === value)?.label || 'Sort'}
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

      {loading ? (
        <LoadingSpinner message="Loading projects…" />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={FolderKanbanIcon}
          title={hasFilters ? 'No projects match these filters' : 'No projects yet'}
          description={
            hasFilters
              ? 'Try a different search term or clear the status and priority filters.'
              : canManage
                ? 'Create your first project, assign a team, then break it down into modules.'
                : 'Projects assigned to your team will appear here.'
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
                onClick={() => setShowModal(true)}
              >
                <PlusIcon className="size-3.5" /> Create project
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <p className="text-[11px] font-semibold text-muted-foreground">
              Showing <span className="text-foreground">{filteredProjects.length}</span> of{' '}
              {projects.length} projects
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[11px] font-bold text-[#009e91] hover:underline dark:text-[#19d6c6]"
              >
                Reset filters
              </button>
            ) : null}
          </div>

          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredProjects.map((project) => (
                <ProjectCard
                  key={project._id}
                  project={project}
                  moduleCount={getProjectModules(modules, project._id).length}
                  canDelete={isSuperAdmin}
                  onOpen={setDetailProject}
                  onCopy={handleCopyId}
                  onDelete={setDeletingProject}
                />
              ))}
            </div>
          ) : (
            <Card className="border-0 py-0 shadow-sm ring-1 ring-border/80">
              <CardContent className="divide-y divide-border/70 p-0">
                {filteredProjects.map((project) => {
                  const moduleCount = getProjectModules(modules, project._id).length
                  return (
                    <button
                      key={project._id}
                      type="button"
                      onClick={() => setDetailProject(project)}
                      className="flex w-full flex-col gap-2 px-4 py-3 text-left transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:gap-4"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <ProjectCode code={project.projectId} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-foreground">
                            {project.name}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {project.assignedTeam?.name || 'Unassigned'} ·{' '}
                            {moduleCount} modules · {project.client || 'Internal'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 sm:w-[230px]">
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-muted-foreground">
                            <span>{project.progress || 0}%</span>
                            <DeadlineMeta deadline={project.deadline} status={project.status} />
                          </div>
                          <ProgressBar value={project.progress} />
                        </div>
                        <StatusBadge status={project.status} />
                      </div>
                    </button>
                  )
                })}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <ProjectDetailSheet
        project={detailProject}
        modules={detailModules}
        canDelete={isSuperAdmin}
        onClose={() => setDetailProject(null)}
        onDelete={(project) => {
          setDetailProject(null)
          setDeletingProject(project)
        }}
      />

      <DeleteProjectDialog
        project={deletingProject}
        onClose={() => setDeletingProject(null)}
        onDeleted={() => loadData({ silent: true })}
      />

      <CreateProjectDialog
        open={showModal}
        onOpenChange={setShowModal}
        teams={teams}
        onCreated={() => loadData({ silent: true })}
      />
    </div>
  )
}
