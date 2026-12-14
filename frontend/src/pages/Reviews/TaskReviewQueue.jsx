import { useCallback, useEffect, useState } from 'react'
import { CheckIcon, ClipboardCheckIcon, EyeIcon, Trash2Icon, UsersIcon, XIcon } from 'lucide-react'
import { toast } from 'sonner'

import { fetchApi } from '../../config/api'
import LoadingSpinner from '../../components/Loader/LoadingSpinner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ProjectCode, SimpleTextStatus } from '@/components/Projects/project-ui'
import { formatDate, formatDeveloperNames } from '@/lib/project-utils'

function getApprovalBadgeClass(status) {
  if (status === 'Verified') {
    return 'border-[#00c5b5]/40 bg-[#00c5b5]/12 text-[#009e91] dark:text-[#19d6c6]'
  }
  if (status === 'TL Verified') {
    return 'border-border bg-muted text-foreground'
  }
  if (status === 'Needs Revision') {
    return 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300'
  }
  if (status === 'Rejected') {
    return 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-400/30 dark:bg-rose-400/10 dark:text-rose-300'
  }
  return 'border-border bg-muted/50 text-muted-foreground'
}

export default function TaskReviewQueue({ currentUser, isActive = true }) {
  const [pendingTasks, setPendingTasks] = useState([])
  const [workUpdates, setWorkUpdates] = useState([])
  const [projects, setProjects] = useState([])
  const [modules, setModules] = useState([])
  const [isUserTeamLead, setIsUserTeamLead] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [rejectModalTask, setRejectModalTask] = useState(null)
  const [rejectComments, setRejectComments] = useState('')
  const [verifyTarget, setVerifyTarget] = useState(null)
  const [viewTarget, setViewTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [verifyStatus, setVerifyStatus] = useState('Verified')
  const [verifyRemarks, setVerifyRemarks] = useState('')
  const [busyId, setBusyId] = useState(null)

  const isManagerRole = ['superadmin', 'superior', 'manager'].includes(currentUser?.role)
  const canReview =
    isManagerRole || currentUser?.role === 'teamlead' || isUserTeamLead

  const loadPendingReviews = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const res = await fetchApi('/reviews/pending')
      setPendingTasks(res.data || [])
      setWorkUpdates(res.workUpdates || [])
      setProjects(res.projects || [])
      setModules(res.modules || [])
      setIsUserTeamLead(Boolean(res.isUserTeamLead))
    } catch (err) {
      setError(err.message || 'Failed to load approvals queue')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!isActive) return undefined
    let cancelled = false
    fetchApi('/reviews/pending')
      .then((res) => {
        if (cancelled) return
        setPendingTasks(res.data || [])
        setWorkUpdates(res.workUpdates || [])
        setProjects(res.projects || [])
        setModules(res.modules || [])
        setIsUserTeamLead(Boolean(res.isUserTeamLead))
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load approvals queue')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [isActive])

  useEffect(() => {
    const handleRefresh = () => {
      loadPendingReviews({ silent: true })
    }
    window.addEventListener('pydahsoft:refresh-approvals', handleRefresh)
    return () => window.removeEventListener('pydahsoft:refresh-approvals', handleRefresh)
  }, [loadPendingReviews])

  const handleApproveTask = async (taskId) => {
    setBusyId(taskId)
    try {
      await fetchApi('/reviews/approve', {
        method: 'POST',
        body: JSON.stringify({ taskId, comments: 'Approved by Team Lead / Manager' }),
      })
      toast.success('Task approved')
      loadPendingReviews({ silent: true })
    } catch (err) {
      toast.error('Approval error', { description: err.message })
    } finally {
      setBusyId(null)
    }
  }

  const handleRejectTask = async (e) => {
    e.preventDefault()
    if (!rejectModalTask || !rejectComments.trim()) return
    setBusyId(rejectModalTask._id)
    try {
      await fetchApi('/reviews/reject', {
        method: 'POST',
        body: JSON.stringify({
          taskId: rejectModalTask._id,
          comments: rejectComments.trim(),
        }),
      })
      toast.success('Task returned for rework')
      setRejectModalTask(null)
      setRejectComments('')
      loadPendingReviews({ silent: true })
    } catch (err) {
      toast.error('Rejection error', { description: err.message })
    } finally {
      setBusyId(null)
    }
  }

  const handleConfirmVerification = async (e) => {
    e.preventDefault()
    if (!verifyTarget) return
    setBusyId(verifyTarget.updateRecordId)
    try {
      await fetchApi(`/work-updates/${verifyTarget.updateRecordId}/verify`, {
        method: 'PUT',
        body: JSON.stringify({
          status: verifyStatus,
          remarks: verifyRemarks,
          projectId: verifyTarget.projectId,
          projectUpdateId: verifyTarget.projectUpdateId,
        }),
      })
      toast.success(`Submission marked as ${verifyStatus}`)
      setVerifyTarget(null)
      setVerifyRemarks('')
      loadPendingReviews({ silent: true })
    } catch (err) {
      toast.error('Verification error', { description: err.message })
    } finally {
      setBusyId(null)
    }
  }

  const handleDeleteApproval = async () => {
    if (!deleteTarget) return
    setBusyId(deleteTarget.updateRecordId)
    try {
      const query = deleteTarget.projectUpdateId
        ? `?projectUpdateId=${encodeURIComponent(deleteTarget.projectUpdateId)}`
        : ''
      await fetchApi(`/work-updates/${deleteTarget.updateRecordId}${query}`, {
        method: 'DELETE',
      })
      toast.success('Approval item deleted')
      setDeleteTarget(null)
      loadPendingReviews({ silent: true })
    } catch (err) {
      toast.error('Delete error', { description: err.message })
    } finally {
      setBusyId(null)
    }
  }

  const assignedProjectsWithStatus = projects.filter(
    (p) => formatDeveloperNames(p) !== 'Unassigned'
  )

  return (
    <div className="space-y-5">
      {error ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-xs font-semibold text-destructive">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={() => loadPendingReviews()}>
            Retry
          </Button>
        </div>
      ) : null}

      {loading ? (
        <LoadingSpinner message="Loading approvals & employee statuses…" />
      ) : (
        <>
          {/* Work Update Approvals (real submitted updates visible to team & reviewers) */}
          <Card className="border border-border py-0 gap-0">
            <CardHeader className="border-b border-border/60 bg-muted/20 px-5 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UsersIcon className="size-4 text-[#009e91] dark:text-[#19d6c6]" />
                  <CardTitle className="text-sm font-bold">
                    Work Update Approvals
                  </CardTitle>
                </div>
                <Badge variant="outline" className="text-[11px]">
                  {workUpdates.length} submissions
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              {workUpdates.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  No work update submissions found yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {workUpdates.map((record) =>
                    (record.projectUpdates || []).map((pu, idx) => {
                      const proj = pu.project
                      const mod = pu.module
                      const itemStatus =
                        pu.submissionStatus || record.submissionStatus || 'Submitted'
                      const remarks = pu.verificationRemarks || record.verificationRemarks
                      const verifier = pu.verifiedBy || record.verifiedBy
                      const devStatus =
                        mod?.developmentStatus ||
                        proj?.developmentStatus ||
                        proj?.status ||
                        'Started'

                      return (
                        <div
                          key={`${record._id}-${pu._id || idx}`}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-muted/20 p-4"
                        >
                          <div className="space-y-2 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2 min-w-0">
                                <ProjectCode code={proj?.projectId || 'PRJ'} />
                                <span className="truncate text-sm font-bold text-foreground">
                                  {pu.projectName || proj?.name || 'Project'}
                                </span>
                                {mod?.name || pu.moduleName ? (
                                  <Badge variant="outline" className="text-[10px]">
                                    {mod?.name || pu.moduleName}
                                  </Badge>
                                ) : null}
                              </div>
                              <Badge
                                variant="outline"
                                className={`text-[10px] font-semibold ${getApprovalBadgeClass(itemStatus)}`}
                              >
                                {itemStatus}
                              </Badge>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                              <span>
                                By{' '}
                                <strong className="text-foreground">
                                  {record.employee?.name || 'Staff'}
                                </strong>{' '}
                                · {formatDate(record.date)}
                              </span>
                              <SimpleTextStatus status={devStatus} />
                            </div>

                            {Array.isArray(pu.updates) && pu.updates.length > 0 ? (
                              <ul className="space-y-1 rounded-lg border border-border/60 bg-background/70 p-2.5 text-xs text-foreground/90">
                                {pu.updates.map((u, uIdx) => (
                                  <li
                                    key={uIdx}
                                    className="flex items-start justify-between gap-2"
                                  >
                                    <span className="truncate">• {u.point}</span>
                                    <span className="shrink-0 text-[10px] text-muted-foreground">
                                      {u.status}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            ) : null}

                            {record.overallSummary ? (
                              <div className="rounded-md border border-border/60 bg-background px-2.5 py-1.5 text-[11px] text-muted-foreground">
                                <strong className="text-foreground">Changes / Commit:</strong>{' '}
                                {record.overallSummary}
                              </div>
                            ) : null}

                            {remarks || verifier?.name ? (
                              <div className="rounded-md border border-border/60 bg-background px-2.5 py-1.5 text-[11px] text-muted-foreground">
                                {verifier?.name ? (
                                  <span className="font-semibold text-foreground">
                                    {verifier.name}:{' '}
                                  </span>
                                ) : null}
                                {remarks || 'Reviewed'}
                              </div>
                            ) : null}
                          </div>

                          <div className="flex justify-end gap-2 border-t border-border/50 pt-2.5">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 gap-1 text-xs"
                              onClick={() =>
                                setViewTarget({
                                  record,
                                  pu,
                                  proj,
                                  mod,
                                  itemStatus,
                                  devStatus,
                                  remarks,
                                  verifier,
                                })
                              }
                            >
                              <EyeIcon className="size-3" /> View
                            </Button>

                            {canReview ? (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1 text-xs"
                                onClick={() => {
                                  setVerifyTarget({
                                    updateRecordId: record._id,
                                    projectId: proj?._id,
                                    projectUpdateId: pu._id,
                                    employee: record.employee,
                                  })
                                  setVerifyRemarks(remarks || '')
                                  setVerifyStatus('Verified')
                                }}
                              >
                                <CheckIcon className="size-3" />{' '}
                                {itemStatus === 'Verified'
                                  ? 'Verified (Edit)'
                                  : isUserTeamLead && !isManagerRole && itemStatus === 'Submitted'
                                    ? 'Verify (TL)'
                                    : 'Approve & Verify'}
                              </Button>
                            ) : null}

                            {canReview ||
                            String(record.employee?._id || '') ===
                              String(currentUser?._id || '') ? (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1 border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-400/30 dark:text-rose-300 text-xs"
                                disabled={busyId === record._id}
                                onClick={() =>
                                  setDeleteTarget({
                                    updateRecordId: record._id,
                                    projectUpdateId: pu._id,
                                    projectName:
                                      pu.projectName || proj?.name || 'Project Update',
                                    employeeName: record.employee?.name || 'Staff',
                                  })
                                }
                              >
                                <Trash2Icon className="size-3" /> Delete
                              </Button>
                            ) : null}
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Employee Project & Module Statuses */}
          <Card className="border border-border py-0 gap-0">
            <CardHeader className="border-b border-border/60 bg-muted/20 px-5 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm font-bold">
                  Employee Status Updates (Projects &amp; Modules)
                </CardTitle>
                <Badge variant="outline" className="text-[11px]">
                  {assignedProjectsWithStatus.length} projects · {modules.length} modules
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {assignedProjectsWithStatus.length === 0 && modules.length === 0 ? (
                <div className="px-5 py-8 text-center text-xs text-muted-foreground">
                  No assigned projects or modules with employee status updates yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/60 bg-muted/30">
                        <th className="px-5 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Code
                        </th>
                        <th className="px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Project / Module
                        </th>
                        <th className="px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Assigned Employee(s)
                        </th>
                        <th className="px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Employee Status
                        </th>
                        <th className="px-5 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Updated
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {assignedProjectsWithStatus.map((proj) => (
                        <tr key={proj._id} className="hover:bg-muted/25">
                          <td className="px-5 py-3">
                            <ProjectCode code={proj.projectId} />
                          </td>
                          <td className="px-3 py-3 font-semibold text-foreground">
                            {proj.name}
                          </td>
                          <td className="px-3 py-3 text-muted-foreground">
                            {formatDeveloperNames(proj, 3)}
                          </td>
                          <td className="px-3 py-3">
                            <SimpleTextStatus
                              status={proj.developmentStatus || proj.status || 'Started'}
                            />
                          </td>
                          <td className="px-5 py-3 text-right text-muted-foreground">
                            {formatDate(proj.updatedAt)}
                          </td>
                        </tr>
                      ))}
                      {modules.map((mod) => (
                        <tr key={mod._id} className="hover:bg-muted/25">
                          <td className="px-5 py-3">
                            <ProjectCode code={mod.moduleId} />
                          </td>
                          <td className="px-3 py-3">
                            <span className="font-semibold text-foreground">{mod.name}</span>
                            {mod.project?.name ? (
                              <span className="ml-1.5 text-[11px] text-muted-foreground">
                                ({mod.project.name})
                              </span>
                            ) : null}
                          </td>
                          <td className="px-3 py-3 text-muted-foreground">
                            {formatDeveloperNames(mod, 3)}
                          </td>
                          <td className="px-3 py-3">
                            <SimpleTextStatus
                              status={mod.developmentStatus || mod.status || 'Started'}
                            />
                          </td>
                          <td className="px-5 py-3 text-right text-muted-foreground">
                            {formatDate(mod.updatedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Pending Task Reviews */}
          {pendingTasks.length > 0 ? (
            <Card className="border border-border py-0 gap-0">
              <CardHeader className="border-b border-border/60 bg-muted/20 px-5 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm font-bold">
                    Pending Task Approvals
                  </CardTitle>
                  <Badge variant="outline" className="text-[11px]">
                    {pendingTasks.length} pending
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                {pendingTasks.map((task) => (
                  <div
                    key={task._id}
                    className="flex flex-col gap-3 rounded-xl border border-border bg-muted/20 p-4 md:flex-row md:items-center md:justify-between"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <ProjectCode code={task.taskId || 'TSK'} />
                        <h3 className="text-sm font-bold text-foreground">{task.title}</h3>
                        <SimpleTextStatus
                          status={
                            task.module?.developmentStatus ||
                            task.project?.developmentStatus ||
                            task.status
                          }
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Assigned Employee:{' '}
                        <strong className="text-foreground">
                          {task.assignedTo?.name || 'Unassigned'}
                        </strong>{' '}
                        · Project:{' '}
                        <strong className="text-foreground">
                          {task.project?.name || 'General'}
                        </strong>
                      </p>
                      {task.remarks ? (
                        <div className="mt-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
                          <strong className="text-foreground">Remarks:</strong> {task.remarks}
                        </div>
                      ) : null}
                    </div>

                    {canReview ? (
                      <div className="flex gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === task._id}
                          onClick={() => setRejectModalTask(task)}
                          className="h-8 gap-1 border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-400/30 dark:text-rose-300 text-xs"
                        >
                          <XIcon className="size-3.5" /> Reject
                        </Button>
                        <Button
                          size="sm"
                          disabled={busyId === task._id}
                          onClick={() => handleApproveTask(task._id)}
                          className="h-8 gap-1 bg-[#00c5b5] text-[#061638] font-bold hover:bg-[#009e91] hover:text-white text-xs"
                        >
                          <CheckIcon className="size-3.5" /> Approve
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-4 text-xs text-muted-foreground">
              <ClipboardCheckIcon className="size-4" />
              No pending tasks waiting for approval.
            </div>
          )}
        </>
      )}

      {/* Full Submission Details Modal */}
      <Dialog
        open={Boolean(viewTarget)}
        onOpenChange={(open) => (!open ? setViewTarget(null) : null)}
      >
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
          {viewTarget ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <ProjectCode code={viewTarget.record.updateId || 'WUP'} />
                  <ProjectCode code={viewTarget.proj?.projectId || 'PRJ'} />
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-semibold ${getApprovalBadgeClass(viewTarget.itemStatus)}`}
                  >
                    {viewTarget.itemStatus}
                  </Badge>
                </div>
                <DialogTitle className="mt-1 text-base font-bold">
                  {viewTarget.pu.projectName || viewTarget.proj?.name || 'Project Update'}
                </DialogTitle>
                <DialogDescription>
                  Submitted by{' '}
                  <strong className="text-foreground">
                    {viewTarget.record.employee?.name || 'Staff'}
                  </strong>{' '}
                  on {formatDate(viewTarget.record.date)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/25 p-3">
                  <div>
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Development Status
                    </span>
                    <div className="mt-1">
                      <SimpleTextStatus status={viewTarget.devStatus} />
                    </div>
                  </div>
                  <div>
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Module
                    </span>
                    <span className="mt-1 block font-semibold text-foreground">
                      {viewTarget.mod?.name || viewTarget.pu.moduleName || 'General Project Work'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Changes / Work Points
                  </span>
                  <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3">
                    {(viewTarget.pu.updates || []).length === 0 ? (
                      <p className="text-muted-foreground">No work points listed.</p>
                    ) : (
                      viewTarget.pu.updates.map((u, idx) => (
                        <div
                          key={idx}
                          className="flex items-start justify-between gap-3 border-b border-border/40 pb-2 last:border-0 last:pb-0"
                        >
                          <p className="font-medium text-foreground leading-relaxed">
                            {idx + 1}. {u.point}
                          </p>
                          <Badge variant="outline" className="shrink-0 text-[10px]">
                            {u.status || 'Completed'}
                          </Badge>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {viewTarget.record.overallSummary ? (
                  <div className="space-y-1">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Commit / Notes
                    </span>
                    <div className="rounded-xl border border-border bg-muted/20 p-3 text-foreground leading-relaxed whitespace-pre-wrap">
                      {viewTarget.record.overallSummary}
                    </div>
                  </div>
                ) : null}

                {viewTarget.remarks || viewTarget.verifier?.name ? (
                  <div className="space-y-1">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Reviewer Feedback
                    </span>
                    <div className="rounded-xl border border-border bg-muted/20 p-3 text-foreground">
                      {viewTarget.verifier?.name ? (
                        <p className="font-semibold mb-1">{viewTarget.verifier.name}</p>
                      ) : null}
                      <p className="text-muted-foreground whitespace-pre-wrap">
                        {viewTarget.remarks || 'Reviewed'}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setViewTarget(null)}>
                  Close
                </Button>
                {canReview ? (
                  <Button
                    className="bg-[#00c5b5] text-[#061638] font-bold hover:bg-[#009e91] hover:text-white"
                    onClick={() => {
                      const t = viewTarget
                      setViewTarget(null)
                      setVerifyTarget({
                        updateRecordId: t.record._id,
                        projectId: t.proj?._id,
                        projectUpdateId: t.pu._id,
                        employee: t.record.employee,
                      })
                      setVerifyRemarks(t.remarks || '')
                      setVerifyStatus('Verified')
                    }}
                  >
                    Review / Approve
                  </Button>
                ) : null}
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Delete Approval Confirmation Modal */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}
      >
        <DialogContent className="max-w-md">
          {deleteTarget ? (
            <>
              <DialogHeader>
                <DialogTitle>Delete Approval Submission?</DialogTitle>
                <DialogDescription>
                  Remove the submission for{' '}
                  <strong className="text-foreground">{deleteTarget.projectName}</strong> by{' '}
                  <strong className="text-foreground">{deleteTarget.employeeName}</strong>?
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={busyId === deleteTarget.updateRecordId}
                  onClick={handleDeleteApproval}
                  className="bg-rose-600 text-white hover:bg-rose-700"
                >
                  {busyId === deleteTarget.updateRecordId ? 'Deleting…' : 'Delete'}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Verify Submission Modal */}
      <Dialog
        open={Boolean(verifyTarget)}
        onOpenChange={(open) => (!open ? setVerifyTarget(null) : null)}
      >
        <DialogContent className="max-w-md">
          {verifyTarget ? (
            <>
              <DialogHeader>
                <DialogTitle>Review Submission</DialogTitle>
                <DialogDescription>
                  Update approval status and feedback for{' '}
                  <strong className="text-foreground">
                    {verifyTarget.employee?.name || 'Staff'}
                  </strong>
                  .
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleConfirmVerification} className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {['Verified', 'Needs Revision', 'Rejected'].map((decision) => (
                    <Button
                      key={decision}
                      type="button"
                      variant={verifyStatus === decision ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setVerifyStatus(decision)}
                      className={
                        verifyStatus === decision
                          ? 'bg-[#00c5b5] text-[#061638] font-bold hover:bg-[#009e91] hover:text-white text-xs'
                          : 'text-xs'
                      }
                    >
                      {decision}
                    </Button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="verify-remarks">Reviewer remarks / comments</Label>
                  <Textarea
                    id="verify-remarks"
                    rows={3}
                    value={verifyRemarks}
                    onChange={(e) => setVerifyRemarks(e.target.value)}
                    placeholder="Add review comments or approval feedback..."
                  />
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setVerifyTarget(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={busyId === verifyTarget.updateRecordId}
                    className="bg-[#00c5b5] text-[#061638] font-bold hover:bg-[#009e91] hover:text-white"
                  >
                    Confirm
                  </Button>
                </DialogFooter>
              </form>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Reject Task Modal */}
      <Dialog
        open={Boolean(rejectModalTask)}
        onOpenChange={(open) => (!open ? setRejectModalTask(null) : null)}
      >
        <DialogContent className="max-w-md">
          {rejectModalTask ? (
            <>
              <DialogHeader>
                <DialogTitle>Reject Task: {rejectModalTask.title}</DialogTitle>
                <DialogDescription>
                  Specify rework reasons and feedback for the employee.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleRejectTask} className="space-y-4">
                <Textarea
                  required
                  rows={3}
                  value={rejectComments}
                  onChange={(e) => setRejectComments(e.target.value)}
                  placeholder="e.g. Please fix edge cases and resubmit."
                />
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setRejectModalTask(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={busyId === rejectModalTask._id}
                    className="bg-rose-600 text-white hover:bg-rose-700"
                  >
                    Confirm Rejection
                  </Button>
                </DialogFooter>
              </form>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
