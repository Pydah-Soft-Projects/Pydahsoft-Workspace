import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ClockIcon,
  LayersIcon,
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
  SparklesIcon,
  Trash2Icon,
  UserRoundIcon,
  UsersIcon,
} from 'lucide-react'
import { toast } from 'sonner'

import { fetchApi } from '../../config/api'
import LoadingSpinner from '../../components/Loader/LoadingSpinner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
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
import { Textarea } from '@/components/ui/textarea'
import {
  DeadlineMeta,
  EmptyState,
  ProgressBar,
  ProjectCode,
  StatCard,
  StatusBadge,
} from '@/components/Projects/project-ui'

const STATUS_OPTIONS = ['ALL', 'Not Started', 'In Progress', 'On Hold', 'Completed']

const EMPTY_MODULE_FORM = {
  name: '',
  description: '',
  project: '',
  assignedTeam: 'none',
  estimatedHours: 10,
  expectedCompletionDate: '',
}

function canManageModules(user) {
  if (!user) return false
  if (['superadmin', 'superior', 'manager', 'teamlead'].includes(user.role)) return true
  const level = user.permissions?.canCreateModules
  return level === true || level === 'write'
}

function getProjectId(module) {
  return typeof module.project === 'object' ? module.project?._id : module.project
}

function formatHours(value) {
  const hours = Number(value)
  if (!Number.isFinite(hours) || hours <= 0) return '0h'
  return `${Number(hours.toFixed(2))}h`
}

function ModuleCard({ module, canManage, canDelete, onAssign, onDelete }) {
  const team = module.assignedTeam
  const lead = team?.teamLead
  const memberCount = team?.members?.length || 0
  const efficiency =
    module.actualHours > 0 && module.estimatedHours > 0
      ? Math.round((module.estimatedHours / module.actualHours) * 100)
      : null

  return (
    <div className="group relative flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 transition-all hover:border-[#00c5b5]/50 hover:shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <ProjectCode code={module.moduleId} />
            <StatusBadge status={module.status} />
          </div>
          <h4 className="mt-1.5 line-clamp-1 text-sm font-bold text-foreground">
            {module.name}
          </h4>
        </div>

        {canManage ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" size="icon-sm" />}
              aria-label="Module actions"
            >
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Module</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => onAssign(module)}>
                  <UsersIcon /> Assign team
                </DropdownMenuItem>
              </DropdownMenuGroup>
              {canDelete ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={() => onDelete(module)}>
                    <Trash2Icon /> Delete module
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      <p className="line-clamp-2 min-h-8 text-[11px] leading-relaxed text-muted-foreground">
        {module.description || 'No module description added.'}
      </p>

      <div className="space-y-1.5 rounded-lg border border-border/70 bg-muted/40 px-2.5 py-2 text-[11px]">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <UsersIcon className="size-3.5" /> Team
          </span>
          <strong className="truncate font-bold text-foreground">
            {team?.name || 'Unassigned'}
          </strong>
        </div>
        {lead ? (
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <UserRoundIcon className="size-3.5" /> Lead
            </span>
            <span className="truncate font-semibold text-[#009e91] dark:text-[#19d6c6]">
              {lead.name}
            </span>
          </div>
        ) : null}
        {memberCount > 0 ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Members</span>
            <span className="font-semibold text-foreground">{memberCount}</span>
          </div>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-bold">
          <span className="uppercase tracking-wider text-muted-foreground">Progress</span>
          <span className="text-[#009e91] dark:text-[#19d6c6]">{module.progress || 0}%</span>
        </div>
        <ProgressBar value={module.progress} />
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-border/60 pt-2.5 text-[10px]">
        <div className="flex items-center gap-2.5 text-muted-foreground">
          <span>
            Est <strong className="font-bold text-foreground">{formatHours(module.estimatedHours)}</strong>
          </span>
          <span>
            Logged <strong className="font-bold text-foreground">{formatHours(module.actualHours)}</strong>
          </span>
        </div>
        {efficiency !== null ? (
          <Badge
            variant="outline"
            className={
              efficiency >= 100
                ? 'h-5 rounded-full border-[#9be9e2] bg-[#e8fbf8] px-1.5 text-[10px] font-bold text-[#00796f] dark:border-[#00c5b5]/30 dark:bg-[#00c5b5]/15 dark:text-[#19d6c6]'
                : 'h-5 rounded-full border-amber-200 bg-amber-50 px-1.5 text-[10px] font-bold text-amber-700 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-300'
            }
          >
            {efficiency}% eff.
          </Badge>
        ) : null}
      </div>
    </div>
  )
}

function CreateModuleForm({ projects, teams, defaultProjectId, onCancel, onCreated }) {
  const [formData, setFormData] = useState(() => ({
    ...EMPTY_MODULE_FORM,
    project: defaultProjectId || projects[0]?._id || '',
  }))
  const [submitting, setSubmitting] = useState(false)

  const update = (patch) => setFormData((prev) => ({ ...prev, ...patch }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!formData.name.trim()) {
      toast.error('Module name is required')
      return
    }
    if (!formData.project) {
      toast.error('Please select a project')
      return
    }

    setSubmitting(true)
    try {
      await fetchApi('/modules', {
        method: 'POST',
        body: JSON.stringify({
          name: formData.name.trim(),
          description: formData.description.trim(),
          project: formData.project,
          assignedTeam: formData.assignedTeam === 'none' ? '' : formData.assignedTeam,
          estimatedHours: Number(formData.estimatedHours) || 0,
          expectedCompletionDate: formData.expectedCompletionDate || undefined,
        }),
      })
      toast.success('Module created', { description: formData.name.trim() })
      onCreated()
    } catch (err) {
      toast.error('Could not create module', { description: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Project</Label>
          <Select
            value={formData.project}
            onValueChange={(value) => update({ project: value || '' })}
          >
            <SelectTrigger className="w-full">
              <SelectValue>
                {(value) =>
                  projects.find((project) => project._id === value)?.name || 'Select project'
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {projects.map((project) => (
                <SelectItem key={project._id} value={project._id}>
                  {project.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="module-name">Module name</Label>
          <Input
            id="module-name"
            required
            value={formData.name}
            onChange={(event) => update({ name: event.target.value })}
            placeholder="e.g. Authentication"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="module-description">Description</Label>
        <Textarea
          id="module-description"
          value={formData.description}
          onChange={(event) => update({ description: event.target.value })}
          placeholder="What does this module cover?"
          rows={3}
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
              <SelectValue>
                {(value) =>
                  !value || value === 'none'
                    ? 'Unassigned'
                    : teams.find((team) => team._id === value)?.name || 'Select team'
                }
              </SelectValue>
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
          <Label htmlFor="module-hours">Estimated hours</Label>
          <Input
            id="module-hours"
            type="number"
            min={0}
            step="0.5"
            value={formData.estimatedHours}
            onChange={(event) => update({ estimatedHours: event.target.value })}
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="module-due">Expected completion</Label>
          <Input
            id="module-due"
            type="date"
            value={formData.expectedCompletionDate}
            onChange={(event) => update({ expectedCompletionDate: event.target.value })}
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
          className="bg-[#00c5b5] font-bold text-[#061638] hover:bg-[#009e91] hover:text-white"
        >
          {submitting ? 'Creating…' : 'Create module'}
        </Button>
      </DialogFooter>
    </form>
  )
}

function CreateModuleDialog({ open, onOpenChange, projects, teams, defaultProjectId, onCreated }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create project module</DialogTitle>
          <DialogDescription>
            Break a project into functional modules.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <CreateModuleForm
            projects={projects}
            teams={teams}
            defaultProjectId={defaultProjectId}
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

function AssignTeamForm({ module, teams, onCancel, onAssigned }) {
  const [selectedTeamId, setSelectedTeamId] = useState(
    () => module.assignedTeam?._id || 'none'
  )
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    try {
      await fetchApi(`/modules/${module._id}/assign-team`, {
        method: 'PUT',
        body: JSON.stringify({
          teamId: selectedTeamId === 'none' ? null : selectedTeamId,
        }),
      })
      toast.success('Team assignment updated', { description: module.name })
      onAssigned()
    } catch (err) {
      toast.error('Could not assign team', { description: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label>Team</Label>
        <Select
          value={selectedTeamId}
          onValueChange={(value) => setSelectedTeamId(value || 'none')}
        >
          <SelectTrigger className="w-full">
            <SelectValue>
              {(value) =>
                !value || value === 'none'
                  ? 'Unassigned'
                  : teams.find((team) => team._id === value)?.name || 'Select team'
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Unassigned</SelectItem>
            {teams.map((team) => (
              <SelectItem key={team._id} value={team._id}>
                {team.name} — Lead: {team.teamLead?.name || 'None'}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={submitting}
          className="bg-[#00c5b5] font-bold text-[#061638] hover:bg-[#009e91] hover:text-white"
        >
          {submitting ? 'Saving…' : 'Confirm assignment'}
        </Button>
      </DialogFooter>
    </form>
  )
}

function AssignTeamDialog({ module, teams, onClose, onAssigned }) {
  return (
    <Dialog open={Boolean(module)} onOpenChange={(next) => (!next ? onClose() : null)}>
      <DialogContent className="max-w-md">
        {module ? (
          <>
            <DialogHeader>
              <DialogTitle>Assign module to team</DialogTitle>
              <DialogDescription>
                Choose the team responsible for <strong className="text-foreground">{module.name}</strong>.
                The team lead can then break it into tasks.
              </DialogDescription>
            </DialogHeader>
            <AssignTeamForm
              key={module._id}
              module={module}
              teams={teams}
              onCancel={onClose}
              onAssigned={() => {
                onClose()
                onAssigned()
              }}
            />
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function DeleteModuleDialog({ module, onClose, onDeleted }) {
  const [submitting, setSubmitting] = useState(false)

  const handleDelete = async () => {
    if (!module) return
    setSubmitting(true)
    try {
      await fetchApi(`/modules/${module._id}`, { method: 'DELETE' })
      toast.success('Module removed', { description: module.name })
      onClose()
      onDeleted()
    } catch (err) {
      toast.error('Could not remove module', { description: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={Boolean(module)} onOpenChange={(next) => (!next ? onClose() : null)}>
      <DialogContent className="max-w-md">
        {module ? (
          <>
            <DialogHeader>
              <DialogTitle>Remove this module?</DialogTitle>
              <DialogDescription>
                <strong className="text-foreground">{module.name}</strong> will be permanently
                deleted.
              </DialogDescription>
            </DialogHeader>

            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11px] font-medium text-rose-700 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-300">
              <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" />
              Only a super admin can delete. This cannot be undone.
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
                {submitting ? 'Removing…' : 'Remove module'}
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

async function fetchModuleWorkspace() {
  const [moduleRes, projectRes, teamRes] = await Promise.all([
    fetchApi('/modules'),
    fetchApi('/projects').catch(() => ({ data: [] })),
    fetchApi('/teams').catch(() => ({ data: [] })),
  ])
  return {
    modules: moduleRes.data || [],
    projects: projectRes.data || [],
    teams: teamRes.data || [],
  }
}

export default function ModuleManagement({ currentUser }) {
  const [modules, setModules] = useState([])
  const [projects, setProjects] = useState([])
  const [teams, setTeams] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [defaultProjectId, setDefaultProjectId] = useState('')
  const [assigningModule, setAssigningModule] = useState(null)
  const [deletingModule, setDeletingModule] = useState(null)
  const [search, setSearch] = useState('')
  const [projectFilter, setProjectFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const data = await fetchModuleWorkspace()
      setModules(data.modules)
      setProjects(data.projects)
      setTeams(data.teams)
    } catch (err) {
      setError(err.message || 'Failed to load modules')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    fetchModuleWorkspace()
      .then((data) => {
        if (cancelled) return
        setModules(data.modules)
        setProjects(data.projects)
        setTeams(data.teams)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load modules')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    const handleOpenModal = () => {
      setDefaultProjectId(projectFilter !== 'ALL' ? projectFilter : '')
      setShowModal(true)
    }
    window.addEventListener('open-create-module-modal', handleOpenModal)
    return () => {
      cancelled = true
      window.removeEventListener('open-create-module-modal', handleOpenModal)
    }
  }, [projectFilter])

  const canManage = canManageModules(currentUser)
  const isSuperAdmin = currentUser?.role === 'superadmin'

  const stats = useMemo(() => {
    const inProgress = modules.filter((module) => module.status === 'In Progress').length
    const completed = modules.filter((module) => module.status === 'Completed').length
    const unassigned = modules.filter((module) => !module.assignedTeam).length
    return { inProgress, completed, unassigned }
  }, [modules])

  const filteredModules = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return modules.filter((module) => {
      if (statusFilter !== 'ALL' && module.status !== statusFilter) return false
      if (projectFilter !== 'ALL' && String(getProjectId(module)) !== String(projectFilter)) {
        return false
      }
      if (!needle) return true
      return [
        module.name,
        module.moduleId,
        module.description,
        module.assignedTeam?.name,
        module.project?.name,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle))
    })
  }, [modules, search, statusFilter, projectFilter])

  const groups = useMemo(() => {
    const visibleProjects =
      projectFilter === 'ALL'
        ? projects
        : projects.filter((project) => String(project._id) === String(projectFilter))

    const projectGroups = visibleProjects.map((project) => ({
      key: project._id,
      project,
      modules: filteredModules.filter(
        (module) => String(getProjectId(module)) === String(project._id)
      ),
    }))

    const knownProjectIds = new Set(projects.map((project) => String(project._id)))
    const standalone = filteredModules.filter(
      (module) => !module.project || !knownProjectIds.has(String(getProjectId(module)))
    )

    return { projectGroups, standalone }
  }, [projects, filteredModules, projectFilter])

  const hasFilters = Boolean(search.trim()) || statusFilter !== 'ALL' || projectFilter !== 'ALL'
  const showEmpty =
    !loading &&
    groups.projectGroups.every((group) => group.modules.length === 0) &&
    groups.standalone.length === 0

  const resetFilters = () => {
    setSearch('')
    setStatusFilter('ALL')
    setProjectFilter('ALL')
  }

  const openCreateModule = (projectId = '') => {
    setDefaultProjectId(projectId)
    setShowModal(true)
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Page hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#071c46] via-[#0b2452] to-[#061638] px-5 py-5 text-white shadow-lg shadow-[#071c46]/20 sm:px-6 sm:py-6">
        <div className="pointer-events-none absolute -top-16 -right-10 size-52 rounded-full bg-[#00c5b5]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 size-44 rounded-full bg-[#19d6c6]/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#19d6c6]">
              <LayersIcon className="size-3.5" /> Functional breakdown
            </p>
            <h2 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
              Project modules
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1">
                <LayersIcon className="size-3.5 text-[#19d6c6]" />
                {modules.length} {modules.length === 1 ? 'module' : 'modules'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1">
                <UsersIcon className="size-3.5 text-[#19d6c6]" />
                {stats.unassigned} unassigned
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1">
                <SparklesIcon className="size-3.5 text-[#19d6c6]" />
                {projects.length} projects
              </span>
            </div>
          </div>

          {canManage ? (
            <Button
              onClick={() => openCreateModule()}
              className="hidden shrink-0 gap-1.5 bg-[#00c5b5] font-bold text-[#061638] shadow-md shadow-[#00c5b5]/25 hover:bg-[#19d6c6] hover:text-[#061638] md:inline-flex"
            >
              <PlusIcon className="size-4" /> New module
            </Button>
          ) : null}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        <StatCard
          icon={LayersIcon}
          label="Total modules"
          value={modules.length}
          hint="Across all projects"
          tone="teal"
        />
        <StatCard
          icon={ClockIcon}
          label="In progress"
          value={stats.inProgress}
          hint="Active functional work"
          tone="sky"
        />
        <StatCard
          icon={CheckCircle2Icon}
          label="Completed"
          value={stats.completed}
          hint="100% approved roll-up"
          tone="navy"
        />
        <StatCard
          icon={UsersIcon}
          label="Unassigned"
          value={stats.unassigned}
          hint="No team ownership yet"
          tone={stats.unassigned > 0 ? 'amber' : 'rose'}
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
              placeholder="Search modules, IDs or teams…"
              className="pl-8"
              aria-label="Search modules"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={projectFilter}
              onValueChange={(value) => setProjectFilter(value || 'ALL')}
            >
              <SelectTrigger className="min-w-[150px] flex-1 sm:flex-none sm:w-[190px]">
                <SelectValue>
                  {(value) =>
                    value === 'ALL'
                      ? `All projects (${projects.length})`
                      : projects.find((project) => project._id === value)?.name || 'All projects'
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All projects ({projects.length})</SelectItem>
                {projects.map((project) => (
                  <SelectItem key={project._id} value={project._id}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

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

            {canManage ? (
              <Button
                onClick={() => openCreateModule()}
                className="h-8 gap-1.5 bg-[#00c5b5] text-xs font-bold text-[#061638] hover:bg-[#009e91] hover:text-white md:hidden"
              >
                <PlusIcon className="size-3.5" /> New module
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

      {loading ? (
        <LoadingSpinner message="Loading project modules…" />
      ) : showEmpty ? (
        <EmptyState
          icon={LayersIcon}
          title={hasFilters ? 'No modules match these filters' : 'No modules yet'}
          description={
            hasFilters
              ? 'Try a different project, status or search term.'
              : canManage
                ? 'Create a module under a project to start breaking work into tasks.'
                : 'Modules assigned to your team will appear here.'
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
                onClick={() => openCreateModule()}
              >
                <PlusIcon className="size-3.5" /> Create module
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-0.5">
            <p className="text-[11px] font-semibold text-muted-foreground">
              Showing <span className="text-foreground">{filteredModules.length}</span> of{' '}
              {modules.length} {modules.length === 1 ? 'module' : 'modules'}
              {projectFilter !== 'ALL' ? ' in this project' : ''}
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

          {groups.projectGroups.map(({ key, project, modules: projectModules }) => {
            if (projectFilter === 'ALL' && projectModules.length === 0) return null

            const projectEstimate = projectModules.reduce(
              (sum, module) => sum + (module.estimatedHours || 0),
              0
            )
            const projectActual = projectModules.reduce(
              (sum, module) => sum + (module.actualHours || 0),
              0
            )

            return (
              <Card
                key={key}
                className="border-0 gap-0 overflow-hidden py-0 shadow-sm ring-1 ring-border/80"
              >
                <div className="h-1 w-full bg-gradient-to-r from-[#00c5b5] via-[#19d6c6] to-[#071c46]" />
                <CardHeader className="border-b border-border/60 bg-muted/25 px-4 py-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ProjectCode code={project.projectId} />
                        <StatusBadge status={project.status} />
                        <Badge
                          variant="outline"
                          className="h-5 rounded-full px-2 text-[10px] font-bold text-muted-foreground"
                        >
                          {projectModules.length}{' '}
                          {projectModules.length === 1 ? 'module' : 'modules'}
                        </Badge>
                      </div>
                      <CardTitle className="mt-1.5 truncate text-sm font-bold">
                        {project.name}
                      </CardTitle>
                      <CardDescription className="line-clamp-1 text-[11px]">
                        {project.description || 'Project module functional group'}
                      </CardDescription>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="min-w-[120px]">
                        <div className="mb-1 flex items-center justify-between text-[10px] font-bold">
                          <span className="uppercase tracking-wider text-muted-foreground">
                            Project progress
                          </span>
                          <span className="text-[#009e91] dark:text-[#19d6c6]">
                            {project.progress || 0}%
                          </span>
                        </div>
                        <ProgressBar value={project.progress} className="w-full sm:w-32" />
                      </div>

                      <div className="hidden flex-col gap-0.5 text-right text-[10px] text-muted-foreground sm:flex">
                        <span>
                          Est <strong className="text-foreground">{formatHours(projectEstimate)}</strong>
                        </span>
                        <span>
                          Logged <strong className="text-foreground">{formatHours(projectActual)}</strong>
                        </span>
                      </div>

                      <DeadlineMeta deadline={project.deadline} status={project.status} />

                      {canManage ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 gap-1 border-[#00c5b5]/50 bg-[#00c5b5]/10 text-[11px] font-bold text-[#00796f] hover:bg-[#00c5b5]/20 dark:text-[#19d6c6]"
                          onClick={() => openCreateModule(project._id)}
                        >
                          <PlusIcon className="size-3.5" /> Add module
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="px-4 py-3.5">
                  {projectModules.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-6 text-center text-[11px] font-medium text-muted-foreground">
                      No modules have been added to {project.name} yet.
                      {canManage ? (
                        <button
                          type="button"
                          onClick={() => openCreateModule(project._id)}
                          className="ml-1 font-bold text-[#009e91] hover:underline dark:text-[#19d6c6]"
                        >
                          Add the first module
                        </button>
                      ) : null}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
                      {projectModules.map((module) => (
                        <ModuleCard
                          key={module._id}
                          module={module}
                          canManage={canManage}
                          canDelete={isSuperAdmin}
                          onAssign={setAssigningModule}
                          onDelete={setDeletingModule}
                        />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}

          {groups.standalone.length > 0 ? (
            <Card className="border-0 gap-0 overflow-hidden py-0 shadow-sm ring-1 ring-border/80">
              <CardHeader className="border-b border-border/60 bg-muted/25 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300">
                    <AlertTriangleIcon className="size-3.5" />
                  </span>
                  <div>
                    <CardTitle className="text-sm font-bold">Unlinked modules</CardTitle>
                    <CardDescription className="text-[11px]">
                      These modules are not attached to a visible project.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-4 py-3.5">
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
                  {groups.standalone.map((module) => (
                    <ModuleCard
                      key={module._id}
                      module={module}
                      canManage={canManage}
                      canDelete={isSuperAdmin}
                      onAssign={setAssigningModule}
                      onDelete={setDeletingModule}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {groups.projectGroups.length === 0 && groups.standalone.length === 0 ? (
            <EmptyState
              icon={LayersIcon}
              title="No projects available"
              description="Create a project first, then add modules under it."
            />
          ) : null}
        </div>
      )}

      <CreateModuleDialog
        open={showModal}
        onOpenChange={setShowModal}
        projects={projects}
        teams={teams}
        defaultProjectId={defaultProjectId}
        onCreated={() => loadData({ silent: true })}
      />

      <AssignTeamDialog
        module={assigningModule}
        teams={teams}
        onClose={() => setAssigningModule(null)}
        onAssigned={() => loadData({ silent: true })}
      />

      <DeleteModuleDialog
        module={deletingModule}
        onClose={() => setDeletingModule(null)}
        onDeleted={() => loadData({ silent: true })}
      />
    </div>
  )
}
