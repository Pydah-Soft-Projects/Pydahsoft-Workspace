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

    const openProjectDetail = (projectId) => {
      if (!projectId) return;
      sessionStorage.setItem('pydahsoft_open_project_id', projectId);
      setActiveTab('projects');
      window.dispatchEvent(new CustomEvent('open-project-detail', { detail: projectId }));
    };

    return (
      <div className="flex flex-col gap-4">
        {/* Header + Compact Count Strip */}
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
            {/* Compact top count pills */}
            <button
              type="button"
              onClick={() => setActiveTab('projects')}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground transition-colors hover:border-[#00c5b5]/60 cursor-pointer"
            >
              <FolderKanbanIcon className="size-3.5 text-[#009e91] dark:text-[#19d6c6]" />
              <span className="text-muted-foreground">Projects</span>
              <span className="font-extrabold tabular-nums">{totalProj}</span>
              <span className="rounded bg-[#00c5b5]/12 px-1.5 py-0.5 text-[10px] font-bold text-[#009e91] dark:text-[#19d6c6]">
                {completedProj} done
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('teams')}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground transition-colors hover:border-[#00c5b5]/60 cursor-pointer"
            >
              <span className="text-muted-foreground">Teams</span>
              <span className="font-extrabold tabular-nums">{summary.totalTeams || 0}</span>
              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                {summary.totalEmployees || 0} staff
              </span>
            </button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setActiveTab('work-updates')}
              className="h-8 gap-1.5 text-xs font-semibold"
            >
              <ClockIcon className="size-3.5" />
              Work Updates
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

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          {/* Projects table (primary wide area, no progress slider) */}
          <Card className="lg:col-span-7 xl:col-span-8">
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
                    <TableHead className="pr-4 text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeProjects.map((proj) => {
                    const statusLabel = proj.developmentStatus || proj.status || 'Started';
                    return (
                      <TableRow
                        key={proj._id}
                        onClick={() => openProjectDetail(proj._id)}
                        className="cursor-pointer transition-colors hover:bg-muted/50"
                      >
                        <TableCell className="pl-4">
                          <Badge variant="outline" className="font-mono text-[11px]">
                            {proj.projectId || 'PRJ'}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-semibold text-sm text-foreground">
                          {proj.name}
                        </TableCell>
                        <TableCell className="pr-4 text-right">
                          <span className="inline-flex items-center gap-2">
                            <Badge variant="secondary" className="text-[11px]">
                              {statusLabel}
                            </Badge>
                            <ArrowRightIcon className="size-3.5 text-muted-foreground" />
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
          </Card>

          <div className="lg:col-span-5 xl:col-span-4">
            <ChartAreaInteractive
              activeProjects={activeProjects}
              timeUtilization={timeData}
            />
          </div>
        </div>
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
        onClick: () => setActiveTab('work-updates'),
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
