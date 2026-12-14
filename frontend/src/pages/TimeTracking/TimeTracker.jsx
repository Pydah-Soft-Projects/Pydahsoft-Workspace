import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import { fetchApi } from '../../config/api';
import LoadingSpinner from '../../components/Loader/LoadingSpinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  PlayIcon,
  PauseIcon,
  SquareIcon,
  SendIcon,
  ClockIcon,
  PlusCircleIcon,
  HistoryIcon,
  CheckCircle2Icon,
  SearchIcon,
  RefreshCwIcon,
  FolderKanbanIcon,
  UserIcon,
  TimerIcon,
  TrendingUpIcon,
  XIcon,
  ArrowRightIcon,
} from 'lucide-react';

export const formatDurationSeconds = (totalSeconds) => {
  const secs = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  if (secs === 0) return '0m';
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return s > 0 ? `${m}m ${s}s` : `${m}m`;
  return `${s}s`;
};

export const formatStopwatch = (totalSeconds) => {
  const secs = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const formatTrackedTime = (hours) => {
  const secs = Math.round((Number(hours) || 0) * 3600);
  return formatDurationSeconds(secs);
};

export default function TimeTracker({ currentUser }) {
  const [assignedTasks, setAssignedTasks] = useState([]);
  const [activeTimer, setActiveTimer] = useState(null);
  const [allRunningTimers, setAllRunningTimers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyTaskId, setBusyTaskId] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Submit for Review Modal
  const [selectedTaskForReview, setSelectedTaskForReview] = useState(null);
  const [submitRemarks, setSubmitRemarks] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Manual Time Log Modal
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualTaskId, setManualTaskId] = useState('');
  const [manualDate, setManualDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [manualStart, setManualStart] = useState('09:30');
  const [manualEnd, setManualEnd] = useState('11:30');
  const [savingManual, setSavingManual] = useState(false);

  // Task History Modal
  const [historyTask, setHistoryTask] = useState(null);
  const [historyEntries, setHistoryEntries] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const isManagerOrLead =
    currentUser?.role === 'superadmin' ||
    currentUser?.role === 'superior' ||
    currentUser?.role === 'teamlead';

  useEffect(() => {
    loadTimeData();
  }, []);

  // 1-second live stopwatch ticker whenever any timer is running
  useEffect(() => {
    if (!activeTimer && allRunningTimers.length === 0) return;
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [activeTimer, allRunningTimers.length]);

  const loadTimeData = async (showSpinner = false) => {
    if (showSpinner || assignedTasks.length === 0) setLoading(true);
    try {
      const [tasksRes, myTimerRes, runningRes] = await Promise.all([
        fetchApi('/tasks'),
        fetchApi('/time/my-active').catch(() => ({ data: null })),
        fetchApi('/time/running').catch(() => ({ data: [] })),
      ]);
      setAssignedTasks(tasksRes.data || []);
      setActiveTimer(myTimerRes.data || null);
      setAllRunningTimers(runningRes.data || []);
      setNowMs(Date.now());
    } catch (err) {
      toast.error(err.message || 'Failed to load time tracker data');
    } finally {
      setLoading(false);
    }
  };

  const getTimerTaskId = (timerObj) => {
    if (!timerObj || !timerObj.task) return null;
    return typeof timerObj.task === 'object' ? timerObj.task._id : timerObj.task;
  };

  const activeTaskId = getTimerTaskId(activeTimer);

  const activeLiveElapsedSec = useMemo(() => {
    if (!activeTimer?.startTime) return 0;
    return Math.max(0, Math.floor((nowMs - new Date(activeTimer.startTime).getTime()) / 1000));
  }, [activeTimer, nowMs]);

  const activeTaskObj = useMemo(() => {
    if (!activeTaskId) return null;
    return (
      assignedTasks.find((t) => String(t._id) === String(activeTaskId)) ||
      (typeof activeTimer?.task === 'object' ? activeTimer.task : null)
    );
  }, [activeTaskId, assignedTasks, activeTimer]);

  const handleStartTimer = async (taskId) => {
    setBusyTaskId(taskId);
    try {
      const res = await fetchApi('/time/start', {
        method: 'POST',
        body: JSON.stringify({ taskId }),
      });
      setActiveTimer(res.data);
      setNowMs(Date.now());
      toast.success('Timer started');
      await loadTimeData(false);
    } catch (err) {
      toast.error(err.message || 'Could not start timer');
    } finally {
      setBusyTaskId(null);
    }
  };

  const handlePauseTimer = async (taskId) => {
    setBusyTaskId(taskId);
    try {
      await fetchApi('/time/pause', {
        method: 'POST',
        body: JSON.stringify({ taskId }),
      });
      setActiveTimer(null);
      toast.success('Timer paused & progress saved');
      await loadTimeData(false);
    } catch (err) {
      toast.error(err.message || 'Could not pause timer');
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleResumeTimer = async (taskId) => {
    setBusyTaskId(taskId);
    try {
      const res = await fetchApi('/time/resume', {
        method: 'POST',
        body: JSON.stringify({ taskId }),
      });
      setActiveTimer(res.data);
      setNowMs(Date.now());
      toast.success('Timer resumed');
      await loadTimeData(false);
    } catch (err) {
      toast.error(err.message || 'Could not resume timer');
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleStopTimer = async (taskId) => {
    setBusyTaskId(taskId);
    try {
      await fetchApi('/time/stop', {
        method: 'POST',
        body: JSON.stringify({ taskId }),
      });
      setActiveTimer(null);
      toast.success('Time entry saved');
      await loadTimeData(false);
    } catch (err) {
      toast.error(err.message || 'Could not stop timer');
    } finally {
      setBusyTaskId(null);
    }
  };

  const openManualModalForTask = (taskId = '') => {
    const defaultId = taskId || assignedTasks[0]?._id || '';
    setManualTaskId(defaultId);
    setManualDate(new Date().toISOString().slice(0, 10));
    setManualModalOpen(true);
  };

  const handleSaveManualLog = async (e) => {
    e.preventDefault();
    if (!manualTaskId) {
      toast.error('Please select a task');
      return;
    }
    const startIso = new Date(`${manualDate}T${manualStart}:00`);
    const endIso = new Date(`${manualDate}T${manualEnd}:00`);
    if (isNaN(startIso.getTime()) || isNaN(endIso.getTime()) || endIso <= startIso) {
      toast.error('End time must be after start time');
      return;
    }

    setSavingManual(true);
    try {
      await fetchApi('/time/manual', {
        method: 'POST',
        body: JSON.stringify({
          taskId: manualTaskId,
          startTime: startIso.toISOString(),
          endTime: endIso.toISOString(),
        }),
      });
      toast.success('Manual time entry recorded');
      setManualModalOpen(false);
      await loadTimeData(false);
    } catch (err) {
      toast.error(err.message || 'Failed to save manual time log');
    } finally {
      setSavingManual(false);
    }
  };

  const openTaskHistory = async (task) => {
    setHistoryTask(task);
    setHistoryEntries([]);
    setLoadingHistory(true);
    try {
      const res = await fetchApi(`/time/task/${task._id}`);
      setHistoryEntries(res.data?.timeEntries || []);
    } catch (err) {
      toast.error(err.message || 'Unable to load time entries');
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!selectedTaskForReview) return;
    setSubmittingReview(true);
    try {
      await fetchApi('/reviews/submit', {
        method: 'POST',
        body: JSON.stringify({
          taskId: selectedTaskForReview._id,
          remarks: submitRemarks,
        }),
      });
      toast.success('Task submitted for review');
      setSelectedTaskForReview(null);
      setSubmitRemarks('');
      await loadTimeData(false);
    } catch (err) {
      toast.error(err.message || 'Submission failed');
    } finally {
      setSubmittingReview(false);
    }
  };

  // Summary metrics
  const summaryStats = useMemo(() => {
    const total = assignedTasks.length;
    const inProgress = assignedTasks.filter(
      (t) => t.status === 'In Progress' || String(t._id) === String(activeTaskId)
    ).length;
    const totalEst = assignedTasks.reduce((s, t) => s + (Number(t.estimatedHours) || 0), 0);
    const totalActBase = assignedTasks.reduce((s, t) => s + (Number(t.actualHours) || 0), 0);
    const totalAct = totalActBase + activeLiveElapsedSec / 3600;
    const efficiency =
      totalAct > 0 && totalEst > 0
        ? Math.min(100, Math.round((totalEst / totalAct) * 100))
        : 100;

    return {
      total,
      inProgress,
      runningCount: allRunningTimers.length || (activeTimer ? 1 : 0),
      totalEst: Number(totalEst.toFixed(1)),
      totalActSeconds: Math.round(totalAct * 3600),
      efficiency,
    };
  }, [assignedTasks, activeTaskId, activeLiveElapsedSec, allRunningTimers.length, activeTimer]);

  const filteredTasks = useMemo(() => {
    return assignedTasks.filter((task) => {
      const isMyRunning = Boolean(activeTaskId && String(activeTaskId) === String(task._id));
      if (statusFilter === 'active') {
        if (!isMyRunning && task.status !== 'In Progress' && task.status !== 'Not Started' && task.status !== 'Rejected') {
          return false;
        }
      } else if (statusFilter === 'paused' && task.status !== 'Paused') {
        return false;
      } else if (statusFilter === 'submitted' && task.status !== 'Submitted for Review') {
        return false;
      } else if (statusFilter === 'approved' && task.status !== 'Approved') {
        return false;
      }

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (task.title || '').toLowerCase().includes(q) ||
        (task.taskId || '').toLowerCase().includes(q) ||
        (task.project?.name || '').toLowerCase().includes(q) ||
        (task.module?.name || '').toLowerCase().includes(q) ||
        (task.assignedTo?.name || '').toLowerCase().includes(q)
      );
    });
  }, [assignedTasks, statusFilter, searchQuery, activeTaskId]);

  if (loading) {
    return <LoadingSpinner message="Loading time tracker..." />;
  }

  return (
    <div className="space-y-5">
      {/* Campo Royal Navy Live Timer Command Bar */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#061638] via-[#071c46] to-[#0b2452] p-4 sm:p-5 text-white border border-[#00c5b5]/30 shadow-md">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#00c5b5]/20 blur-2xl"
        />
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {activeTimer ? (
            <>
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#00c5b5] text-[#061638] shadow-lg shadow-[#00c5b5]/30">
                  <TimerIcon className="size-5 animate-pulse" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00c5b5]/20 border border-[#00c5b5]/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#19d6c6]">
                      <span className="size-1.5 rounded-full bg-[#19d6c6] animate-ping" />
                      Recording Live
                    </span>
                    {activeTaskObj?.taskId && (
                      <span className="font-mono text-xs text-slate-300">
                        {activeTaskObj.taskId}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1 truncate text-sm sm:text-base font-bold text-white">
                    {activeTaskObj?.title || 'Active Task Session'}
                  </h2>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
                <div className="rounded-xl bg-[#061638]/80 border border-white/10 px-3.5 py-1.5 text-right">
                  <span className="block text-[9px] uppercase tracking-wider text-slate-400">
                    Current Session
                  </span>
                  <span className="font-mono text-lg sm:text-xl font-black tabular-nums text-[#19d6c6]">
                    {formatStopwatch(activeLiveElapsedSec)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busyTaskId === activeTaskId}
                    onClick={() => handlePauseTimer(activeTaskId)}
                    className="h-9 bg-white/12 text-white hover:bg-white/20 border border-white/15 gap-1.5 text-xs font-semibold"
                  >
                    <PauseIcon className="size-3.5" />
                    Pause
                  </Button>
                  <Button
                    size="sm"
                    disabled={busyTaskId === activeTaskId}
                    onClick={() => handleStopTimer(activeTaskId)}
                    className="h-9 bg-rose-500 hover:bg-rose-600 text-white gap-1.5 text-xs font-semibold"
                  >
                    <SquareIcon className="size-3.5 fill-current" />
                    Stop &amp; Save
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3.5">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#00c5b5]/15 border border-[#00c5b5]/35 text-[#19d6c6]">
                  <ClockIcon className="size-5" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-white">
                    Workspace Time Tracker
                  </h2>
                  <p className="text-xs text-slate-300">
                    Start a live task stopwatch, pause/resume intervals, or log completed work hours manually.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {assignedTasks.length > 0 && (
                  <Button
                    size="sm"
                    onClick={() => openManualModalForTask()}
                    className="h-9 bg-[#00c5b5] text-[#061638] hover:bg-[#19d6c6] font-bold gap-1.5 text-xs shadow-md shadow-[#00c5b5]/25"
                  >
                    <PlusCircleIcon className="size-3.5" />
                    Log Manual Time
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => loadTimeData(true)}
                  className="h-9 bg-white/10 text-white hover:bg-white/20 border border-white/15 gap-1.5 text-xs"
                >
                  <RefreshCwIcon className="size-3.5" />
                  Sync
                </Button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Campo KPI Metrics Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="border-t-2 border-t-[#071c46] dark:border-t-[#00c5b5]">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Tracked Tasks</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{summaryStats.total}</p>
              <p className="mt-0.5 text-[11px] text-[#009e91] dark:text-[#19d6c6] font-medium">
                {summaryStats.inProgress} active
              </p>
            </div>
            <div className="flex size-10 items-center justify-center rounded-xl bg-[#071c46]/8 dark:bg-[#00c5b5]/15 text-[#071c46] dark:text-[#19d6c6]">
              <FolderKanbanIcon className="size-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-t-2 border-t-[#00c5b5]">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Live Sessions</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#009e91] dark:text-[#19d6c6]">
                {summaryStats.runningCount}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {summaryStats.runningCount > 0 ? 'Currently running' : 'No active timers'}
              </p>
            </div>
            <div className="flex size-10 items-center justify-center rounded-xl bg-[#00c5b5]/15 text-[#009e91] dark:text-[#19d6c6]">
              <TimerIcon className="size-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-t-2 border-t-[#009e91]">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Logged</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">
                {formatDurationSeconds(summaryStats.totalActSeconds)}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                of {summaryStats.totalEst}h estimated
              </p>
            </div>
            <div className="flex size-10 items-center justify-center rounded-xl bg-[#00c5b5]/15 text-[#009e91] dark:text-[#19d6c6]">
              <ClockIcon className="size-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-t-2 border-t-[#38bdf8]">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Efficiency</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">
                {summaryStats.efficiency}%
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Estimate vs. actual pace
              </p>
            </div>
            <div className="flex size-10 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400">
              <TrendingUpIcon className="size-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={statusFilter} onValueChange={setStatusFilter}>
          <TabsList className="h-9 flex-wrap">
            <TabsTrigger value="all" className="text-xs px-3">
              All ({assignedTasks.length})
            </TabsTrigger>
            <TabsTrigger value="active" className="text-xs px-3">
              Active
            </TabsTrigger>
            <TabsTrigger value="paused" className="text-xs px-3">
              Paused
            </TabsTrigger>
            <TabsTrigger value="submitted" className="text-xs px-3">
              In Review
            </TabsTrigger>
            <TabsTrigger value="approved" className="text-xs px-3">
              Approved
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:w-68">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search task, code, project, or staff..."
            className="h-9 pl-8 text-xs"
          />
        </div>
      </div>

      {/* Task Cards Grid */}
      {assignedTasks.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-[#00c5b5]/12 text-[#009e91] dark:text-[#19d6c6]">
              <ClockIcon className="size-6" />
            </div>
            <h3 className="text-sm font-bold">No tasks available to track yet</h3>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Create or assign tasks under Teams &amp; Tasks to begin recording live sessions and time logs.
            </p>
            <Button
              size="sm"
              className="mt-4 gap-1.5 text-xs font-semibold"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent('pydahsoft:switch-tab', { detail: 'teams' })
                )
              }
            >
              <span>Open Teams &amp; Tasks</span>
              <ArrowRightIcon className="size-3.5" />
            </Button>
          </CardContent>
        </Card>
      ) : filteredTasks.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center text-xs text-muted-foreground">
            No tasks match your current filter.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredTasks.map((task) => {
            const isMyRunning = Boolean(
              activeTaskId && String(activeTaskId) === String(task._id)
            );
            const otherRunning = allRunningTimers.find(
              (rt) =>
                String(getTimerTaskId(rt)) === String(task._id) && !isMyRunning
            );
            const otherElapsedSec = otherRunning?.startTime
              ? Math.max(0, Math.floor((nowMs - new Date(otherRunning.startTime).getTime()) / 1000))
              : 0;

            const estHours = Number(task.estimatedHours) || 0;
            const baseSeconds = Math.round((Number(task.actualHours) || 0) * 3600);
            const totalTrackedSeconds =
              baseSeconds + (isMyRunning ? activeLiveElapsedSec : otherElapsedSec);
            const totalTrackedHours = totalTrackedSeconds / 3600;

            const efficiency =
              totalTrackedHours > 0 && estHours > 0
                ? Math.min(100, Math.round((estHours / totalTrackedHours) * 100))
                : estHours > 0
                  ? 100
                  : 0;

            const budgetPct =
              estHours > 0
                ? Math.min(100, Math.round((totalTrackedHours / estHours) * 100))
                : totalTrackedSeconds > 0
                  ? 100
                  : 0;

            const isApproved = task.status === 'Approved';
            const isSubmitted = task.status === 'Submitted for Review';
            const isPaused = task.status === 'Paused' && !isMyRunning;
            const isBusy = busyTaskId === task._id;

            return (
              <Card
                key={task._id}
                className={`transition-all ${
                  isMyRunning
                    ? 'border-2 border-[#00c5b5] shadow-[0_12px_32px_-10px_rgba(0,197,181,0.3)]'
                    : 'hover:border-[#00c5b5]/50'
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className="border-[#071c46]/20 bg-[#071c46]/5 text-[#071c46] dark:border-[#00c5b5]/30 dark:bg-[#00c5b5]/10 dark:text-[#19d6c6] font-mono text-[10px] font-bold"
                        >
                          {task.taskId || 'TSK'}
                        </Badge>
                        {task.project?.name && (
                          <Badge variant="secondary" className="text-[10px] font-medium">
                            {task.project.name}
                          </Badge>
                        )}
                        {task.priority && (
                          <Badge
                            variant="outline"
                            className={`text-[10px] ${
                              task.priority === 'High'
                                ? 'border-rose-500/30 text-rose-600 dark:text-rose-400'
                                : task.priority === 'Medium'
                                  ? 'border-amber-500/30 text-amber-700 dark:text-amber-400'
                                  : 'border-border text-muted-foreground'
                            }`}
                          >
                            {task.priority}
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-sm font-bold leading-snug">
                        {task.title}
                      </CardTitle>
                      {isManagerOrLead && task.assignedTo && (
                        <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <UserIcon className="size-3 text-[#00c5b5]" />
                          <span>{task.assignedTo.name}</span>
                        </p>
                      )}
                    </div>

                    <Badge
                      className={`shrink-0 text-[10px] font-semibold ${
                        isMyRunning || otherRunning
                          ? 'bg-[#00c5b5] text-[#061638]'
                          : isApproved
                            ? 'bg-teal-500/15 text-[#009e91] dark:text-[#19d6c6] border border-[#00c5b5]/30'
                            : isSubmitted
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30'
                              : isPaused
                                ? 'bg-sky-500/15 text-sky-700 dark:text-sky-400 border border-sky-500/30'
                                : 'bg-secondary text-secondary-foreground'
                      }`}
                    >
                      {isMyRunning
                        ? `Live · ${formatStopwatch(activeLiveElapsedSec)}`
                        : otherRunning
                          ? `${otherRunning.employee?.name || 'Staff'} · ${formatStopwatch(otherElapsedSec)}`
                          : task.status}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3.5">
                  {/* Metrics Strip */}
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-border/70 bg-muted/50 p-2.5 text-center">
                    <div>
                      <span className="block text-[10px] font-medium text-muted-foreground">
                        Estimated
                      </span>
                      <strong className="text-xs font-bold tabular-nums">
                        {estHours}h
                      </strong>
                    </div>
                    <div className="border-x border-border/70">
                      <span className="block text-[10px] font-medium text-muted-foreground">
                        Tracked
                      </span>
                      <strong className="text-xs font-bold tabular-nums text-[#009e91] dark:text-[#19d6c6]">
                        {formatDurationSeconds(totalTrackedSeconds)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] font-medium text-muted-foreground">
                        Efficiency
                      </span>
                      <strong
                        className={`text-xs font-bold tabular-nums ${
                          efficiency >= 90
                            ? 'text-[#009e91] dark:text-[#19d6c6]'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {efficiency}%
                      </strong>
                    </div>
                  </div>

                  {/* Time Budget Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>Time Utilization</span>
                      <span className="font-semibold tabular-nums">{budgetPct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          totalTrackedHours > estHours && estHours > 0
                            ? 'bg-amber-500'
                            : 'bg-gradient-to-r from-[#071c46] via-[#009e91] to-[#00c5b5] dark:from-[#009e91] dark:to-[#19d6c6]'
                        }`}
                        style={{ width: `${budgetPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Action Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {isApproved ? (
                      <div className="flex flex-1 items-center justify-between rounded-xl border border-[#00c5b5]/30 bg-[#00c5b5]/10 px-3 py-2 text-xs font-semibold text-[#009e91] dark:text-[#19d6c6]">
                        <span className="inline-flex items-center gap-1.5">
                          <CheckCircle2Icon className="size-3.5" />
                          Approved &amp; Completed
                        </span>
                      </div>
                    ) : isSubmitted ? (
                      <div className="flex-1 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-center text-xs font-semibold text-amber-700 dark:text-amber-400">
                        Awaiting Quality Review
                      </div>
                    ) : isMyRunning ? (
                      <div className="flex flex-1 items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handlePauseTimer(task._id)}
                          className="h-8 flex-1 gap-1.5 text-xs font-semibold"
                        >
                          <PauseIcon className="size-3.5" />
                          Pause
                        </Button>
                        <Button
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleStopTimer(task._id)}
                          className="h-8 flex-1 bg-rose-600 hover:bg-rose-700 text-white gap-1.5 text-xs font-semibold"
                        >
                          <SquareIcon className="size-3 fill-current" />
                          Stop &amp; Save
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-1 items-center gap-2">
                        {isPaused ? (
                          <Button
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleResumeTimer(task._id)}
                            className="h-8 flex-1 bg-[#071c46] hover:bg-[#0b2452] text-white dark:bg-[#00c5b5] dark:text-[#061638] dark:hover:bg-[#19d6c6] gap-1.5 text-xs font-semibold"
                          >
                            <PlayIcon className="size-3.5 fill-current" />
                            Resume
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleStartTimer(task._id)}
                            className="h-8 flex-1 bg-[#071c46] hover:bg-[#0b2452] text-white dark:bg-[#00c5b5] dark:text-[#061638] dark:hover:bg-[#19d6c6] gap-1.5 text-xs font-semibold"
                          >
                            <PlayIcon className="size-3.5 fill-current" />
                            {totalTrackedSeconds > 0 ? 'Continue Timer' : 'Start Timer'}
                          </Button>
                        )}

                        {totalTrackedSeconds > 0 && (
                          <Button
                            size="sm"
                            onClick={() => setSelectedTaskForReview(task)}
                            className="h-8 flex-1 bg-[#00c5b5] hover:bg-[#009e91] text-[#061638] hover:text-white gap-1.5 text-xs font-bold"
                          >
                            <SendIcon className="size-3.5" />
                            Submit Review
                          </Button>
                        )}
                      </div>
                    )}

                    {/* Quick Manual Log & Session History Icons */}
                    <div className="flex items-center gap-1">
                      {!isApproved && !isSubmitted && (
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          onClick={() => openManualModalForTask(task._id)}
                          title="Log Manual Time"
                          className="size-8"
                        >
                          <PlusCircleIcon className="size-3.5 text-[#009e91] dark:text-[#19d6c6]" />
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        onClick={() => openTaskHistory(task)}
                        title="View Time Log History"
                        className="size-8"
                      >
                        <HistoryIcon className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Manual Time Log Modal */}
      {manualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <Card className="w-full max-w-md shadow-2xl">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base font-bold">Log Manual Time</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Record an offline or completed work interval
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setManualModalOpen(false)}
              >
                <XIcon className="size-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveManualLog} className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Task</Label>
                  <select
                    required
                    value={manualTaskId}
                    onChange={(e) => setManualTaskId(e.target.value)}
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">Select task...</option>
                    {assignedTasks
                      .filter((t) => t.status !== 'Approved')
                      .map((t) => (
                        <option key={t._id} value={t._id}>
                          {t.taskId ? `[${t.taskId}] ` : ''}
                          {t.title}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Date</Label>
                  <Input
                    type="date"
                    required
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Start Time</Label>
                    <Input
                      type="time"
                      required
                      value={manualStart}
                      onChange={(e) => setManualStart(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">End Time</Label>
                    <Input
                      type="time"
                      required
                      value={manualEnd}
                      onChange={(e) => setManualEnd(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setManualModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={savingManual}>
                    {savingManual ? 'Saving...' : 'Save Time Entry'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Time Entry History Modal */}
      {historyTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <Card className="w-full max-w-lg shadow-2xl">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div className="min-w-0">
                <CardTitle className="text-base font-bold truncate">
                  Time Logs · {historyTask.title}
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Recorded work intervals for {historyTask.taskId || 'task'}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setHistoryTask(null)}
              >
                <XIcon className="size-4" />
              </Button>
            </CardHeader>
            <CardContent>
              {loadingHistory ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  Loading sessions...
                </p>
              ) : historyEntries.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No time entries recorded for this task yet.
                </p>
              ) : (
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {historyEntries.map((entry) => {
                    const liveSec =
                      entry.status === 'Running' && entry.startTime
                        ? Math.max(
                            0,
                            Math.floor(
                              (nowMs - new Date(entry.startTime).getTime()) / 1000
                            )
                          )
                        : entry.durationSeconds || 0;
                    return (
                      <div
                        key={entry._id}
                        className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3 py-2.5 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="font-semibold">
                            {new Date(entry.startTime).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })}{' '}
                            ·{' '}
                            {new Date(entry.startTime).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                            {entry.endTime
                              ? ` – ${new Date(entry.endTime).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}`
                              : ' – Running'}
                          </div>
                          {entry.employee?.name && (
                            <div className="text-[11px] text-muted-foreground">
                              {entry.employee.name}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={entry.status === 'Running' ? 'default' : 'outline'}
                            className="font-mono text-[11px]"
                          >
                            {formatDurationSeconds(liveSec)}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Submit for Review Modal */}
      {selectedTaskForReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <Card className="w-full max-w-md shadow-2xl">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div className="min-w-0">
                <CardTitle className="text-base font-bold truncate">
                  Submit for Quality Review
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">
                  {selectedTaskForReview.title}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setSelectedTaskForReview(null)}
              >
                <XIcon className="size-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Completion Summary</Label>
                  <textarea
                    required
                    rows={3}
                    value={submitRemarks}
                    onChange={(e) => setSubmitRemarks(e.target.value)}
                    placeholder="Summarize what was completed and verified..."
                    className="w-full rounded-lg border border-input bg-background p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedTaskForReview(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={submittingReview}>
                    {submittingReview ? 'Submitting...' : 'Confirm Submission'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
