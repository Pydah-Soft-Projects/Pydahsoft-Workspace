import { useState, useEffect } from 'react';
import { fetchApi } from '../../config/api';
import EmployeeDashboardView from './EmployeeDashboardView';
import DashboardChatBox from '../../components/Chat/DashboardChatBox';
import LoadingSpinner from '../../components/Loader/LoadingSpinner';
import { SectionCards } from '@/components/section-cards';
import { ChartAreaInteractive } from '@/components/chart-area-interactive';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ArrowLeftIcon, ArrowRightIcon, ClockIcon, FolderKanbanIcon, VideoIcon } from 'lucide-react';

export default function DashboardOverview({
  user,
  setActiveTab,
  viewAsEmployeeId: propViewAsEmployeeId,
  setViewAsEmployeeId: propSetViewAsEmployeeId,
  employeeList: propEmployeeList,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [localViewAsEmployeeId, setLocalViewAsEmployeeId] = useState(null);
  const [localEmployeeList, setLocalEmployeeList] = useState([]);

  const viewAsEmployeeId =
    propViewAsEmployeeId !== undefined ? propViewAsEmployeeId : localViewAsEmployeeId;
  const setViewAsEmployeeId = propSetViewAsEmployeeId || setLocalViewAsEmployeeId;
  const employeeList = propEmployeeList || localEmployeeList;

  useEffect(() => {
    if ((user.role === 'superadmin' || user.role === 'superior') && !propEmployeeList) {
      fetchApi('/employees')
        .then((res) => setLocalEmployeeList(res.data || []))
        .catch(() => {});
    }
  }, [user, propEmployeeList]);

  useEffect(() => {
    setData(null);
    setLoading(true);
    loadDashboard();
  }, [user, viewAsEmployeeId]);

  const loadDashboard = async () => {
    if (!data) setLoading(true);
    setError('');
    try {
      let endpoint = '/dashboard/employee';
      if (viewAsEmployeeId) {
        endpoint = `/dashboard/employee?employeeId=${encodeURIComponent(String(viewAsEmployeeId))}`;
      } else if (user.role === 'superior' || user.role === 'superadmin') {
        endpoint = '/dashboard/superior';
      } else if (user.role === 'teamlead') {
        endpoint = '/dashboard/teamlead';
      }

      const res = await fetchApi(endpoint);
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !data) {
    return <LoadingSpinner fullScreen message="Loading workspace..." />;
  }

  if (error) {
    return (
      <Card className="border-destructive/40">
        <CardContent className="flex items-center justify-between py-4 text-sm text-destructive">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={loadDashboard}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (user.role === 'employee' || viewAsEmployeeId) {
    return (
      <div className="space-y-4">
        {viewAsEmployeeId && (
          <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-2.5 text-xs">
            <span className="font-medium text-muted-foreground">
              Viewing staff workspace:{' '}
              <strong className="text-foreground">
                {data?.employeeProfile?.name || 'Staff Member'}
              </strong>
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 text-xs"
              onClick={() => setViewAsEmployeeId(null)}
            >
              <ArrowLeftIcon className="size-3.5" />
              All Organization
            </Button>
          </div>
        )}
        <EmployeeDashboardView
          user={viewAsEmployeeId ? data?.employeeProfile || user : user}
          data={data}
          setActiveTab={setActiveTab}
          reloadDashboard={loadDashboard}
        />
      </div>
    );
  }

  // Superior / Super Admin Overview (powered by dashboard-01 SectionCards + ChartAreaInteractive + shadcn Table)
  if (user.role === 'superior' || user.role === 'superadmin') {
    const summary = data?.summary || {};
    const timeData = data?.timeUtilization || {};
    const activeProjects = data?.activeProjects || [];

    const totalProj = activeProjects.length || summary.totalProjects || 0;
    const completedProj = activeProjects.filter((p) => (p.progress || 0) >= 100).length;
    const atRiskProj = summary.projectsAtRisk || 0;

    const estHours = timeData.totalEstimatedHours || 0;
    const actHours = timeData.totalActualHours || 0;
    let safeEfficiency = 100;
    if (actHours > 0 && estHours > 0) {
      safeEfficiency =
        actHours <= estHours
          ? 100
          : Math.max(0, Math.round((estHours / actHours) * 100));
    }

    const overviewCards = [
      {
        title: 'Active Projects',
        value: totalProj,
        badge: `${completedProj} Completed`,
        footerTitle: 'View all projects & modules',
        footerSubtitle: 'Track milestones across lifecycle stages',
        onClick: () => setActiveTab('projects'),
      },
      {
        title: 'Teams & Staff',
        value: `${summary.totalTeams || 0} Teams`,
        badge: `${summary.totalEmployees || 0} Staff`,
        footerTitle: 'Manage teams & assignments',
        footerSubtitle: 'Active roster across departments',
        onClick: () => setActiveTab('teams'),
      },
      {
        title: 'Projects At Risk',
        value: atRiskProj,
        tone: atRiskProj > 0 ? 'alert' : 'normal',
        badge: `${summary.delayedTasksCount || 0} Delayed`,
        footerTitle:
          atRiskProj > 0 ? 'Requires schedule review' : 'All timelines healthy',
        footerSubtitle: `${summary.blockedTasksCount || 0} blocked tasks reported`,
        onClick: () => setActiveTab('reviews'),
      },
      {
        title: 'Time Efficiency',
        value: `${safeEfficiency}%`,
        badge: `${actHours}h / ${estHours}h`,
        footerTitle:
          actHours <= estHours ? 'Within allocated hours' : 'Exceeding estimate',
        footerSubtitle: 'Logged vs. estimated effort',
        onClick: () => setActiveTab('analytics'),
      },
    ];

    return (
      <div className="flex flex-col gap-5">
        {/* Campo Royal Navy Executive Workspace Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#061638] via-[#071c46] to-[#0b2452] p-4 sm:p-5 text-white border border-[#00c5b5]/30 shadow-md">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#00c5b5]/20 blur-2xl"
          />
          <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-[#00c5b5]/20 border border-[#00c5b5]/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#19d6c6]">
                  {user.role === 'superadmin' ? 'Super Admin' : 'Executive Scope'}
                </span>
              </div>
              <h2 className="mt-1.5 text-base sm:text-lg font-extrabold tracking-tight text-white">
                Welcome back, <span className="text-[#19d6c6]">{user.name}</span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                onClick={() => setActiveTab('projects')}
                className="h-8 bg-[#00c5b5] text-[#061638] hover:bg-[#19d6c6] font-bold gap-1.5 text-xs shadow-sm"
              >
                <FolderKanbanIcon className="size-3.5" />
                Projects
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setActiveTab('time-tracker')}
                className="h-8 bg-white/10 text-white hover:bg-white/20 border border-white/15 gap-1.5 text-xs font-semibold"
              >
                <ClockIcon className="size-3.5 text-[#19d6c6]" />
                Time Tracker
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setActiveTab('meetings')}
                className="h-8 bg-white/10 text-white hover:bg-white/20 border border-white/15 gap-1.5 text-xs font-semibold"
              >
                <VideoIcon className="size-3.5 text-[#19d6c6]" />
                Meetings
              </Button>
            </div>
          </div>
        </div>

        <SectionCards cards={overviewCards} />

        <ChartAreaInteractive
          activeProjects={activeProjects}
          timeUtilization={timeData}
        />

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Active Projects
            </CardTitle>
            <CardDescription className="text-xs">
              Real-time completion rollup across active workspace projects
            </CardDescription>
            <CardAction>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs"
                onClick={() => setActiveTab('projects')}
              >
                Manage Projects
                <ArrowRightIcon className="size-3.5" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {activeProjects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
                No active projects created yet.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-28">Code</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead className="hidden sm:table-cell">Status</TableHead>
                    <TableHead className="w-48 text-right">Progress</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeProjects.map((proj) => {
                    const prog = Math.min(100, Math.max(0, Number(proj.progress) || 0));
                    return (
                      <TableRow key={proj._id}>
                        <TableCell>
                          <Badge variant="outline" className="font-mono text-[11px]">
                            {proj.projectId || 'PRJ'}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">{proj.name}</TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <Badge
                            variant="secondary"
                            className="text-[11px] font-medium"
                          >
                            {proj.status || (prog >= 100 ? 'Completed' : 'In Progress')}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2.5">
                            <div className="h-2 w-24 overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full bg-[#00c5b5] transition-all duration-500"
                                style={{ width: `${prog}%` }}
                              />
                            </div>
                            <span className="w-9 text-xs font-semibold tabular-nums">
                              {prog}%
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Team Lead Overview
  if (user.role === 'teamlead') {
    const stats = data?.taskStats || {};
    const leadCards = [
      {
        title: 'Total Tasks',
        value: stats.totalTasks || 0,
        badge: 'Assigned',
        footerTitle: 'Manage team tasks',
        footerSubtitle: 'All tasks under your modules',
        onClick: () => setActiveTab('teams'),
      },
      {
        title: 'Pending Approvals',
        value: stats.pendingReviewsCount || 0,
        tone: (stats.pendingReviewsCount || 0) > 0 ? 'alert' : 'normal',
        badge: 'Review Queue',
        footerTitle: 'Approve or request rework',
        footerSubtitle: 'Submitted by team members',
        onClick: () => setActiveTab('reviews'),
      },
      {
        title: 'In Progress',
        value: stats.inProgressCount || 0,
        badge: 'Active',
        footerTitle: 'Daily work execution',
        footerSubtitle: 'Currently tracked tasks',
        onClick: () => setActiveTab('daily-plans'),
      },
      {
        title: 'Approved Tasks',
        value: stats.approvedCount || 0,
        badge: 'Verified',
        footerTitle: 'View analytics',
        footerSubtitle: 'Quality-verified deliverables',
        onClick: () => setActiveTab('analytics'),
      },
    ];

    return (
      <div className="flex flex-col gap-5">
        <SectionCards cards={leadCards} />

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Pending Task Approvals
            </CardTitle>
            <CardDescription className="text-xs">
              Submitted work awaiting quality review
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!data?.pendingReviewQueue || data.pendingReviewQueue.length === 0 ? (
              <p className="py-4 text-xs text-muted-foreground">
                No tasks waiting for review.
              </p>
            ) : (
              <div className="space-y-2.5">
                {data.pendingReviewQueue.map((t) => (
                  <div
                    key={t._id}
                    className="flex items-center justify-between rounded-xl border border-border bg-muted/40 p-3"
                  >
                    <div>
                      <strong className="block text-xs font-semibold text-foreground">
                        {t.title}
                      </strong>
                      <span className="text-[11px] text-muted-foreground">
                        Assigned to {t.assignedTo?.name || 'Member'}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      className="h-8 gap-1 text-xs"
                      onClick={() => setActiveTab('reviews')}
                    >
                      Review
                      <ArrowRightIcon className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <DashboardChatBox currentUser={user} employeeList={employeeList} />
      </div>
    );
  }

  return (
    <EmployeeDashboardView
      user={user}
      data={data}
      setActiveTab={setActiveTab}
      reloadDashboard={loadDashboard}
    />
  );
}
