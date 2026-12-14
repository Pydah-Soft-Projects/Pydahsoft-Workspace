import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangleIcon,
  EyeIcon,
  LayersIcon,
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
  DeadlineMeta,
  DeveloperMultiSelect,
  EmptyState,
  ProjectCode,
  SimpleTextStatus,
} from '@/components/Projects/project-ui'
import {
  formatDate,
  formatDeveloperNames,
  getEffectiveDevelopers,
  getExplicitDevelopers,
} from '@/lib/project-utils'

const EMPTY_MODULE_FORM = {
  name: '',
  description: '',
  project: '',
  assignedTeam: 'none',
  assignedDevelopers: [],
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

function getModuleDisplayStatus(module) {
  return module?.developmentStatus || module?.status || 'Started'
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

function ModuleCard({
  module,
  canManage,
  canDelete,
  onView,
  onEdit,
  onAssign,
  onDelete,
}) {
  const team = module.assignedTeam
  const devSummary = formatDeveloperNames(module, 2)
  const displayStatus = getModuleDisplayStatus(module)

  return (
    <div
      onClick={() => onView(module)}
      className="group relative flex flex-col gap-3.5 rounded-xl border border-border bg-card p-4 transition-all hover:border-[#00c5b5]/60 cursor-pointer"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <ProjectCode code={module.moduleId} />
            <SimpleTextStatus status={displayStatus} />
          </div>
          <h4 className="mt-2 line-clamp-1 text-sm font-bold text-foreground group-hover:text-[#009e91] dark:group-hover:text-[#19d6c6]">
            {module.name}
          </h4>
        </div>

        {canManage ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" size="icon-sm" />}
              aria-label="Module actions"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuGroup>
                <DropdownMenuLabel>Module</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => onView(module)}>
                  <EyeIcon /> View statuses
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onEdit(module)}>
                  <PencilIcon /> Edit module
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onAssign(module)}>
                  <UsersIcon /> Assign developers / team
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

      {module.description ? (
        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {module.description}
        </p>
      ) : null}

      <div className="mt-auto space-y-2 rounded-lg border border-border/60 bg-muted/25 p-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-muted-foreground">
            <UserRoundIcon className="size-3.5" />
            Assigned Dev
          </span>
          <strong className="truncate text-right font-semibold text-foreground">
            {devSummary}
          </strong>
        </div>

        {team?.name ? (
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 text-muted-foreground">
              <UsersIcon className="size-3.5" /> Team
            </span>
            <span className="truncate font-medium text-foreground">{team.name}</span>
          </div>
        ) : null}

        {module.expectedCompletionDate ? (
          <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2">
            <span className="text-muted-foreground">Target date</span>
            <span className="font-medium text-foreground">
              {formatDate(module.expectedCompletionDate)}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  )
}

function ModuleForm({
  initialModule,
  projects,
  teams,
  employees,
  defaultProjectId,
  onCancel,
  onSaved,
}) {
  const isEdit = Boolean(initialModule)
  const [formData, setFormData] = useState(() =>
    initialModule
      ? {
          name: initialModule.name || '',
          description: initialModule.description || '',
          project: getProjectId(initialModule) || '',
          assignedTeam: initialModule.assignedTeam?._id || 'none',
          assignedDevelopers: getExplicitDevelopers(initialModule).map((d) =>
            String(d._id)
          ),
          estimatedHours: initialModule.estimatedHours ?? 10,
          expectedCompletionDate: initialModule.expectedCompletionDate
            ? new Date(initialModule.expectedCompletionDate).toISOString().slice(0, 10)
            : '',
        }
      : {
          ...EMPTY_MODULE_FORM,
          project: defaultProjectId || projects[0]?._id || '',
        }
  )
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
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        project: formData.project,
        assignedTeam: formData.assignedTeam === 'none' ? '' : formData.assignedTeam,
        assignedDevelopers: formData.assignedDevelopers,
        assignedDeveloper: formData.assignedDevelopers[0] || '',
        estimatedHours: Number(formData.estimatedHours) || 0,
        expectedCompletionDate: formData.expectedCompletionDate || undefined,
      }

      if (isEdit) {
        await fetchApi(`/modules/${initialModule._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        toast.success('Module updated', { description: payload.name })
      } else {
        await fetchApi('/modules', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        toast.success('Module created', { description: payload.name })
      }
      onSaved()
    } catch (err) {
      toast.error(isEdit ? 'Could not update module' : 'Could not create module', {
        description: err.message,
      })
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
          placeholder="What does this module cover? (optional)"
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
          {submitting
            ? isEdit
              ? 'Saving…'
              : 'Creating…'
            : isEdit
              ? 'Save changes'
              : 'Create module'}
        </Button>
      </DialogFooter>
    </form>
  )
}

function ModuleFormDialog({
  open,
  module,
  onOpenChange,
  projects,
  teams,
  employees,
  defaultProjectId,
  onSaved,
}) {
  const isEdit = Boolean(module)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit module' : 'Create project module'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update module ownership or completion target. Status is updated from Work Updates.'
              : 'Break a project into functional modules and assign developers.'}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <ModuleForm
            key={module?._id || `new-${defaultProjectId || 'any'}`}
            initialModule={module}
            projects={projects}
            teams={teams}
            employees={employees}
            defaultProjectId={defaultProjectId}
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

function AssignTeamForm({ module, teams, employees, onCancel, onAssigned }) {
  const [selectedTeamId, setSelectedTeamId] = useState(
    () => module.assignedTeam?._id || 'none'
  )
  const [selectedDeveloperIds, setSelectedDeveloperIds] = useState(() =>
    getExplicitDevelopers(module).map((d) => String(d._id))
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
          assignedDevelopers: selectedDeveloperIds,
          assignedDeveloper: selectedDeveloperIds[0] || null,
        }),
      })
      toast.success('Assignment updated', { description: module.name })
      onAssigned()
    } catch (err) {
      toast.error('Could not update assignment', { description: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label>Assigned developer(s)</Label>
          <span className="text-[11px] font-medium text-muted-foreground">
            {selectedDeveloperIds.length} selected
          </span>
        </div>
        <DeveloperMultiSelect
          employees={employees}
          selectedIds={selectedDeveloperIds}
          onChange={setSelectedDeveloperIds}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Assigned team</Label>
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

function AssignTeamDialog({ module, teams, employees, onClose, onAssigned }) {
  return (
    <Dialog open={Boolean(module)} onOpenChange={(next) => (!next ? onClose() : null)}>
      <DialogContent className="max-w-md">
        {module ? (
          <>
            <DialogHeader>
              <DialogTitle>Assign module ownership</DialogTitle>
              <DialogDescription>
                Choose the developer or team responsible for{' '}
                <strong className="text-foreground">{module.name}</strong>.
              </DialogDescription>
            </DialogHeader>
            <AssignTeamForm
              key={module._id}
              module={module}
              teams={teams}
              employees={employees}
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
  const [moduleRes, projectRes, teamRes, empRes] = await Promise.all([
    fetchApi('/modules'),
    fetchApi('/projects').catch(() => ({ data: [] })),
    fetchApi('/teams').catch(() => ({ data: [] })),
    fetchApi('/employees?purpose=assign').catch(() => ({ data: [] })),
  ])
  return {
    modules: moduleRes.data || [],
    projects: projectRes.data || [],
    teams: teamRes.data || [],
    employees: empRes.data || [],
  }
}

export default function ModuleManagement({ currentUser }) {
  const [modules, setModules] = useState([])
  const [projects, setProjects] = useState([])
  const [teams, setTeams] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [viewingModule, setViewingModule] = useState(null)
  const [editingModule, setEditingModule] = useState(null)
  const [defaultProjectId, setDefaultProjectId] = useState('')
  const [assigningModule, setAssigningModule] = useState(null)
  const [deletingModule, setDeletingModule] = useState(null)
  const [search, setSearch] = useState('')
  const [projectFilter, setProjectFilter] = useState('ALL')

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const data = await fetchModuleWorkspace()
      setModules(data.modules)
      setProjects(data.projects)
      setTeams(data.teams)
      setEmployees(data.employees)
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
        setEmployees(data.employees)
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

  const filteredModules = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return modules.filter((module) => {
      if (projectFilter !== 'ALL' && String(getProjectId(module)) !== String(projectFilter)) {
        return false
      }
      if (!needle) return true
      return [
        module.name,
        module.moduleId,
        module.description,
        module.assignedTeam?.name,
        ...getEffectiveDevelopers(module).map((d) => d.name),
        module.developmentStatus,
        module.project?.name,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle))
    })
  }, [modules, search, projectFilter])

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

  const hasFilters = Boolean(search.trim()) || projectFilter !== 'ALL'
  const showEmpty =
    !loading &&
    groups.projectGroups.every((group) => group.modules.length === 0) &&
    groups.standalone.length === 0

  const resetFilters = () => {
    setSearch('')
    setProjectFilter('ALL')
  }

  const openCreateModule = (projectId = '') => {
    setDefaultProjectId(projectId)
    setShowModal(true)
  }

  return (
    <div className="space-y-4">
      {/* Clean single-row toolbar */}
      <Card className="border-0 py-0 ring-1 ring-border/80">
        <CardContent className="flex flex-col gap-2.5 px-3 py-3 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search modules, IDs, developer or status…"
              className="pl-8"
              aria-label="Search modules"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={projectFilter}
              onValueChange={(value) => setProjectFilter(value || 'ALL')}
            >
              <SelectTrigger className="min-w-[160px] flex-1 sm:flex-none sm:w-[200px]">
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

            {canManage ? (
              <Button
                onClick={() => openCreateModule()}
                className="gap-1.5 bg-[#00c5b5] font-bold text-[#061638] hover:bg-[#19d6c6] hover:text-[#061638]"
              >
                <PlusIcon className="size-4" /> New module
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
              ? 'Try a different project or search term.'
              : canManage
                ? 'Create a module under a project to break work into trackable pieces.'
                : 'Modules assigned to you or your team will appear here.'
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
            <p className="text-xs font-medium text-muted-foreground">
              Showing <span className="font-semibold text-foreground">{filteredModules.length}</span> of{' '}
              {modules.length} {modules.length === 1 ? 'module' : 'modules'}
              {projectFilter !== 'ALL' ? ' in this project' : ''}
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

          {groups.projectGroups.map(({ key, project, modules: projectModules }) => {
            if (projectFilter === 'ALL' && projectModules.length === 0) return null

            return (
              <Card
                key={key}
                className="gap-0 overflow-hidden border border-border py-0 shadow-none"
              >
                <CardHeader className="border-b border-border/60 bg-muted/20 px-5 py-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <ProjectCode code={project.projectId} />
                        <SimpleTextStatus
                          status={project.developmentStatus || project.status}
                        />
                        <Badge
                          variant="outline"
                          className="h-5 rounded-full px-2 text-[10px] font-bold text-muted-foreground"
                        >
                          {projectModules.length}{' '}
                          {projectModules.length === 1 ? 'module' : 'modules'}
                        </Badge>
                      </div>
                      <CardTitle className="mt-1.5 truncate text-base font-bold">
                        {project.name}
                      </CardTitle>
                      {project.description ? (
                        <CardDescription className="line-clamp-1 text-xs">
                          {project.description}
                        </CardDescription>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <DeadlineMeta deadline={project.deadline} status={project.status} />

                      {canManage ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1 border-[#00c5b5]/50 bg-[#00c5b5]/10 text-xs font-bold text-[#00796f] hover:bg-[#00c5b5]/20 dark:text-[#19d6c6]"
                          onClick={() => openCreateModule(project._id)}
                        >
                          <PlusIcon className="size-3.5" /> Add module
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-5">
                  {projectModules.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-6 text-center text-xs font-medium text-muted-foreground">
                      No modules added to {project.name} yet.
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
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {projectModules.map((module) => (
                        <ModuleCard
                          key={module._id}
                          module={module}
                          canManage={canManage}
                          canDelete={isSuperAdmin}
                          onView={setViewingModule}
                          onEdit={setEditingModule}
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
                    <CardDescription className="text-xs">
                      These modules are not attached to a visible project.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-4 py-3.5">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {groups.standalone.map((module) => (
                    <ModuleCard
                      key={module._id}
                      module={module}
                      canManage={canManage}
                      canDelete={isSuperAdmin}
                      onView={setViewingModule}
                      onEdit={setEditingModule}
                      onAssign={setAssigningModule}
                      onDelete={setDeletingModule}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}

      <ModuleFormDialog
        open={showModal}
        module={null}
        onOpenChange={setShowModal}
        projects={projects}
        teams={teams}
        employees={employees}
        defaultProjectId={defaultProjectId}
        onSaved={() => loadData({ silent: true })}
      />

      <ModuleFormDialog
        open={Boolean(editingModule)}
        module={editingModule}
        onOpenChange={(next) => (!next ? setEditingModule(null) : null)}
        projects={projects}
        teams={teams}
        employees={employees}
        defaultProjectId=""
        onSaved={() => loadData({ silent: true })}
      />

      <AssignTeamDialog
        module={assigningModule}
        teams={teams}
        employees={employees}
        onClose={() => setAssigningModule(null)}
        onAssigned={() => loadData({ silent: true })}
      />

      <DeleteModuleDialog
        module={deletingModule}
        onClose={() => setDeletingModule(null)}
        onDeleted={() => loadData({ silent: true })}
      />

      <Dialog
        open={Boolean(viewingModule)}
        onOpenChange={(open) => {
          if (!open) setViewingModule(null)
        }}
      >
        <DialogContent className="sm:max-w-xl">
          {viewingModule ? (() => {
            const seen = new Set()
            const people = []
            const addPerson = (person) => {
              if (!person || typeof person !== 'object') return
              const id = String(person._id || '')
              if (!id || seen.has(id)) return
              seen.add(id)
              people.push(person)
            }
            getEffectiveDevelopers(viewingModule).forEach(addPerson)
            if (Array.isArray(viewingModule.memberStatuses)) {
              viewingModule.memberStatuses.forEach((entry) => addPerson(entry?.user))
            }
            return (
              <>
                <DialogHeader>
                  <div className="flex flex-wrap items-center gap-2">
                    <ProjectCode code={viewingModule.moduleId} />
                    <SimpleTextStatus status={getModuleDisplayStatus(viewingModule)} />
                  </div>
                  <DialogTitle className="text-lg font-bold text-foreground">
                    {viewingModule.name}
                  </DialogTitle>
                  {viewingModule.description ? (
                    <DialogDescription className="text-xs leading-relaxed">
                      {viewingModule.description}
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
                        {viewingModule.assignedTeam?.name || 'Unassigned'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                        Target Date
                      </span>
                      <span className="font-semibold text-foreground">
                        {viewingModule.expectedCompletionDate
                          ? formatDate(viewingModule.expectedCompletionDate)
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
                    {people.length === 0 ? (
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
                            {people.map((person) => {
                              const entry = getMemberStatusEntry(viewingModule, person._id)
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
            )
          })() : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
