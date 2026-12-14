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
        footerTitle: 'View projects & modules',
        onClick: () => setActiveTab('projects'),
      },
      {
        title: 'Teams & Staff',
        value: `${summary.totalTeams || 0} Teams`,
        badge: `${summary.totalEmployees || 0} Staff`,
        footerTitle: 'Manage teams',
        onClick: () => setActiveTab('teams'),
      },
      {
        title: 'Time Efficiency',
        value: `${safeEfficiency}%`,
        badge: `${actHours}h / ${estHours}h`,
        footerTitle: actHours <= estHours ? 'Within allocated hours' : 'Exceeding estimate',
        onClick: () => setActiveTab('analytics'),
      },
    ];

    return (
      <div className="flex flex-col gap-4">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              {user.role === 'superadmin' ? 'Super Admin' : 'Executive'}
            </p>
            <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-foreground">
              {user.name}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={() => setActiveTab('projects')}
              className="h-8 bg-[#00c5b5] text-[#061638] hover:bg-[#009e91] hover:text-white font-bold gap-1.5 text-xs"
            >
              <FolderKanbanIcon className="size-3.5" />
              Projects
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setActiveTab('time-tracker')}
              className="h-8 gap-1.5 text-xs font-semibold"
            >
              <ClockIcon className="size-3.5" />
              Time Tracker
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setActiveTab('meetings')}
              className="h-8 gap-1.5 text-xs font-semibold"
            >
              <VideoIcon className="size-3.5" />
              Meetings
            </Button>
          </div>
        </div>

        <SectionCards cards={overviewCards} />

        <ChartAreaInteractive
          activeProjects={activeProjects}
          timeUtilization={timeData}
        />

        {/* Projects table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">Active Projects</CardTitle>
            <CardAction>
              <Button
                variant="outline"
                size="sm"
                className="h-7 gap-1 text-xs"
                onClick={() => setActiveTab('projects')}
              >
                All projects
                <ArrowRightIcon className="size-3" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="p-0">
            {activeProjects.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                No active projects yet.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24 pl-4">Code</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead className="hidden sm:table-cell">Status</TableHead>
                    <TableHead className="w-44 pr-4 text-right">Progress</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeProjects.map((proj) => {
                    const prog = Math.min(100, Math.max(0, Number(proj.progress) || 0));
                    return (
                      <TableRow key={proj._id}>
                        <TableCell className="pl-4">
                          <Badge variant="outline" className="font-mono text-[11px]">
                            {proj.projectId || 'PRJ'}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium text-sm">{proj.name}</TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <Badge variant="secondary" className="text-[11px]">
                            {proj.status || (prog >= 100 ? 'Completed' : 'In Progress')}
                          </Badge>
                        </TableCell>
                        <TableCell className="pr-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full bg-[#00c5b5] transition-all duration-500"
                                style={{ width: `${prog}%` }}
                              />
                            </div>
                            <span className="w-8 text-xs font-semibold tabular-nums text-muted-foreground">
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
        onClick: () => setActiveTab('teams'),
      },
      {
        title: 'Pending Approvals',
        value: stats.pendingReviewsCount || 0,
        tone: (stats.pendingReviewsCount || 0) > 0 ? 'alert' : 'normal',
        badge: 'Review Queue',
        footerTitle: 'Approve or request rework',
        onClick: () => setActiveTab('reviews'),
      },
      {
        title: 'In Progress',
        value: stats.inProgressCount || 0,
        badge: 'Active',
        footerTitle: 'Daily work execution',
        onClick: () => setActiveTab('daily-plans'),
      },
      {
        title: 'Approved Tasks',
        value: stats.approvedCount || 0,
        badge: 'Verified',
        footerTitle: 'View analytics',
        onClick: () => setActiveTab('analytics'),
      },
    ];

    return (
      <div className="flex flex-col gap-5">
        <SectionCards cards={leadCards} />

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">Pending Approvals</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {!data?.pendingReviewQueue || data.pendingReviewQueue.length === 0 ? (
              <p className="px-4 py-6 text-xs text-muted-foreground">
                No tasks waiting for review.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {data.pendingReviewQueue.map((t) => (
                  <div
                    key={t._id}
                    className="flex items-center justify-between px-4 py-3"
                  >
                    <div>
                      <strong className="block text-xs font-semibold text-foreground">
                        {t.title}
                      </strong>
                      <span className="text-[11px] text-muted-foreground">
                        {t.assignedTo?.name || 'Member'}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      className="h-7 gap-1 text-xs"
                      onClick={() => setActiveTab('reviews')}
                    >
                      Review
                      <ArrowRightIcon className="size-3" />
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
