import { useCallback, useEffect, useMemo, useState } from 'react'
import {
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
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
  DeveloperMultiSelect,
  EmptyState,
  ProjectCode,
} from '@/components/Projects/project-ui'

function TeamForm({ team, employees, onCancel, onSaved }) {
  const isEdit = Boolean(team)
  const [name, setName] = useState(() => team?.name || '')
  const [teamLead, setTeamLead] = useState(() =>
    team ? (typeof team.teamLead === 'object' ? team.teamLead?._id || '' : team.teamLead || '') : ''
  )
  const [members, setMembers] = useState(() =>
    team ? (team.members || []).map((m) => (typeof m === 'object' ? String(m._id) : String(m))) : []
  )
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim() || !teamLead) {
      toast.error('Team name and Team Lead are required')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        name: name.trim(),
        teamLead,
        members,
      }
      if (isEdit) {
        await fetchApi(`/teams/${team._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        toast.success('Team updated', { description: payload.name })
      } else {
        await fetchApi('/teams', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        toast.success('Team created', { description: payload.name })
      }
      onSaved()
    } catch (err) {
      toast.error(isEdit ? 'Could not update team' : 'Could not create team', {
        description: err.message,
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="team-name">Team name</Label>
        <Input
          id="team-name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Core Platform Team"
        />
      </div>

      <div className="space-y-1.5">
        <Label>Team Lead</Label>
        <Select value={teamLead} onValueChange={(v) => setTeamLead(v || '')}>
          <SelectTrigger className="w-full">
            <SelectValue>
              {(value) =>
                employees.find((u) => String(u._id) === String(value))?.name ||
                'Select Team Lead'
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {employees.map((u) => (
              <SelectItem key={u._id} value={u._id}>
                {u.name} ({u.role?.toUpperCase() || 'EMPLOYEE'})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label>Team members</Label>
          <span className="text-[11px] font-medium text-muted-foreground">
            {members.length} selected
          </span>
        </div>
        <DeveloperMultiSelect
          employees={employees}
          selectedIds={members}
          onChange={setMembers}
          emptyLabel="No employees available"
        />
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
              : 'Create team'}
        </Button>
      </DialogFooter>
    </form>
  )
}

function TeamFormDialog({ open, team, employees, onOpenChange, onSaved }) {
  const isEdit = Boolean(team)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? `Edit Team: ${team?.name}` : 'Create New Team'}</DialogTitle>
          <DialogDescription>
            Assign a team lead and select team members.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <TeamForm
            key={team?._id || 'new'}
            team={team}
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

export default function TeamManagement({ currentUser }) {
  const [teams, setTeams] = useState([])
  const [allUsers, setAllUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingTeam, setEditingTeam] = useState(null)
  const [deletingTeam, setDeletingTeam] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const [teamsRes, usersRes] = await Promise.all([
        fetchApi('/teams'),
        fetchApi('/employees?purpose=assign').catch(() => ({ data: [] })),
      ])
      setTeams(teamsRes.data || [])
      setAllUsers(usersRes.data || [])
    } catch (err) {
      setError(err.message || 'Failed to load teams data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetchApi('/teams'),
      fetchApi('/employees?purpose=assign').catch(() => ({ data: [] })),
    ])
      .then(([teamsRes, usersRes]) => {
        if (cancelled) return
        setTeams(teamsRes.data || [])
        setAllUsers(usersRes.data || [])
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load teams data')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    const handleOpenModal = () => setShowCreateModal(true)
    window.addEventListener('open-create-team-modal', handleOpenModal)
    return () => {
      cancelled = true
      window.removeEventListener('open-create-team-modal', handleOpenModal)
    }
  }, [])

  const isManager =
    currentUser?.role === 'superior' ||
    currentUser?.role === 'superadmin' ||
    currentUser?.role === 'manager'
  const isSuperAdmin = currentUser?.role === 'superadmin'
  const currentUserId = String(currentUser?._id || currentUser?.id || '')

  const displayedTeams = useMemo(() => {
    const scoped = isManager
      ? teams
      : teams.filter((team) => {
          const leadId =
            typeof team.teamLead === 'object' ? team.teamLead?._id : team.teamLead
          const memberIds = (team.members || []).map((m) =>
            typeof m === 'object' ? String(m?._id) : String(m)
          )
          return (
            (leadId && String(leadId) === currentUserId) ||
            memberIds.includes(currentUserId)
          )
        })

    const needle = search.trim().toLowerCase()
    if (!needle) return scoped
    return scoped.filter((team) =>
      [
        team.name,
        team.teamId,
        team.teamLead?.name,
        ...(team.members || []).map((m) => (typeof m === 'object' ? m.name : '')),
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(needle))
    )
  }, [teams, isManager, currentUserId, search])

  const handleConfirmDelete = async () => {
    if (!deletingTeam) return
    setDeleting(true)
    try {
      await fetchApi(`/teams/${deletingTeam._id}`, { method: 'DELETE' })
      toast.success('Team deleted', { description: deletingTeam.name })
      setDeletingTeam(null)
      loadData({ silent: true })
    } catch (err) {
      toast.error('Failed to delete team', { description: err.message })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <Card className="border-0 py-0 ring-1 ring-border/80">
        <CardContent className="flex flex-col gap-2.5 px-3 py-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search teams, IDs, lead, or members…"
              className="pl-8"
              aria-label="Search teams"
            />
          </div>
          {isManager ? (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="gap-1.5 bg-[#00c5b5] text-[#061638] font-bold hover:bg-[#19d6c6] hover:text-[#061638]"
            >
              <PlusIcon className="size-4" /> New team
            </Button>
          ) : null}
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
        <LoadingSpinner message="Loading teams…" />
      ) : displayedTeams.length === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title={search.trim() ? 'No teams match your search' : 'No teams yet'}
          description={
            search.trim()
              ? 'Try another team name, lead, or member.'
              : isManager
                ? 'Create a team and assign a lead and developers.'
                : 'Teams you lead or belong to will appear here.'
          }
          action={
            search.trim() ? (
              <Button variant="outline" size="sm" onClick={() => setSearch('')}>
                Clear search
              </Button>
            ) : isManager ? (
              <Button
                size="sm"
                onClick={() => setShowCreateModal(true)}
                className="gap-1.5 bg-[#00c5b5] text-[#061638] font-bold hover:bg-[#009e91] hover:text-white"
              >
                <PlusIcon className="size-3.5" /> Create team
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {displayedTeams.map((team) => {
            const membersList = team.members || []
            const projectsList = team.projects || []

            return (
              <Card
                key={team._id}
                className="flex flex-col justify-between border border-border bg-card py-0 gap-0 transition-all hover:border-[#00c5b5]/60"
              >
                <CardHeader className="border-b border-border/60 px-5 py-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <ProjectCode code={team.teamId || 'TEAM'} />
                        <Badge
                          variant="outline"
                          className="h-5 rounded-md border-border bg-muted/40 px-2 text-[10px] font-semibold uppercase text-muted-foreground"
                        >
                          {team.status || 'Active'}
                        </Badge>
                      </div>
                      <CardTitle className="mt-2 truncate text-base font-bold text-foreground">
                        {team.name}
                      </CardTitle>
                    </div>

                    {isManager ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 gap-1 text-xs"
                          onClick={() => setEditingTeam(team)}
                        >
                          <PencilIcon className="size-3" /> Edit
                        </Button>
                        {isSuperAdmin ? (
                          <Button
                            size="icon-sm"
                            variant="outline"
                            className="h-7 w-7 border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-400/30 dark:text-rose-300"
                            onClick={() => setDeletingTeam(team)}
                            aria-label="Delete team"
                          >
                            <Trash2Icon className="size-3.5" />
                          </Button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </CardHeader>

                <CardContent className="space-y-3.5 px-5 py-4 text-xs">
                  {/* Team Lead */}
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/25 px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                      <UserRoundIcon className="size-3.5 text-[#009e91] dark:text-[#19d6c6]" />
                      Team Lead
                    </span>
                    <div className="flex items-center gap-2 min-w-0">
                      {team.teamLead?.name ? (
                        <>
                          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted border border-border text-[10px] font-bold text-foreground">
                            {team.teamLead.name.charAt(0).toUpperCase()}
                          </span>
                          <span className="truncate font-semibold text-foreground">
                            {team.teamLead.name}
                          </span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">Unassigned</span>
                      )}
                    </div>
                  </div>

                  {/* Members */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <span>Members ({membersList.length})</span>
                      {projectsList.length > 0 ? (
                        <span>
                          {projectsList.length}{' '}
                          {projectsList.length === 1 ? 'project' : 'projects'}
                        </span>
                      ) : null}
                    </div>
                    {membersList.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No members added yet.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {membersList.map((m) => {
                          const memberId = typeof m === 'object' ? m._id : m
                          const memberName = typeof m === 'object' ? m.name : m
                          return (
                            <span
                              key={memberId}
                              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1 text-xs font-medium text-foreground"
                            >
                              <span className="flex size-4 items-center justify-center rounded-full bg-background border border-border text-[9px] font-bold">
                                {(memberName || 'M').charAt(0).toUpperCase()}
                              </span>
                              {memberName}
                            </span>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </CardContent>

                {projectsList.length > 0 ? (
                  <CardFooter className="border-t border-border/60 bg-muted/15 px-5 py-2.5 text-[11px] text-muted-foreground">
                    Projects:{' '}
                    <span className="ml-1 truncate font-semibold text-foreground">
                      {projectsList.map((p) => p.name).filter(Boolean).join(', ')}
                    </span>
                  </CardFooter>
                ) : null}
              </Card>
            )
          })}
        </div>
      )}

      <TeamFormDialog
        open={showCreateModal}
        team={null}
        employees={allUsers}
        onOpenChange={setShowCreateModal}
        onSaved={() => loadData({ silent: true })}
      />

      <TeamFormDialog
        open={Boolean(editingTeam)}
        team={editingTeam}
        employees={allUsers}
        onOpenChange={(open) => (!open ? setEditingTeam(null) : null)}
        onSaved={() => loadData({ silent: true })}
      />

      <Dialog
        open={Boolean(deletingTeam)}
        onOpenChange={(open) => (!open ? setDeletingTeam(null) : null)}
      >
        <DialogContent className="max-w-md">
          {deletingTeam ? (
            <>
              <DialogHeader>
                <DialogTitle>Delete Team?</DialogTitle>
                <DialogDescription>
                  Are you sure you want to delete{' '}
                  <strong className="text-foreground">{deletingTeam.name}</strong>?
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDeletingTeam(null)}>
                  Cancel
                </Button>
                <Button
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="bg-rose-600 text-white hover:bg-rose-700"
                >
                  {deleting ? 'Deleting…' : 'Delete team'}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
