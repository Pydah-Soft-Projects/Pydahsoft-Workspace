const Project = require('../models/Project');
const Team = require('../models/Team');
const Task = require('../models/Task');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const Module = require('../models/Module');
const TimeEntry = require('../models/TimeEntry');
const DailyPlan = require('../models/DailyPlan');
const WorkUpdate = require('../models/WorkUpdate');
const { calculateEmployeePerformance } = require('./performanceService');
const { getUserAssignedProjectIds } = require('../utils/projectAccess');

const getSuperiorDashboard = async () => {
  const [
    totalProjects,
    activeProjects,
    totalTeams,
    totalEmployees,
    pendingReviewsCount,
    delayedTasksCount,
    blockedTasksCount,
    allTasks,
    recentAuditLogs
  ] = await Promise.all([
    Project.countDocuments(),
    Project.find()
      .populate('assignedTeam', 'name')
      .populate('assignedDeveloper', 'name')
      .populate('assignedDevelopers', 'name')
      .sort({ updatedAt: -1 })
      .limit(20),
    Team.countDocuments(),
    User.countDocuments({ role: { $in: ['employee', 'teamlead'] } }),
    Task.countDocuments({ status: 'Submitted for Review' }),
    Task.countDocuments({ status: 'Delayed' }),
    Task.countDocuments({ status: 'Blocked' }),
    Task.find().select('estimatedHours actualHours status'),
    AuditLog.find().populate('performedBy', 'name username role').sort({ createdAt: -1 }).limit(10)
  ]);

  let totalOrgEstHours = 0;
  let totalOrgActHours = 0;
  allTasks.forEach((t) => {
    totalOrgEstHours += t.estimatedHours || 0;
    totalOrgActHours += t.actualHours || 0;
  });

  const orgEfficiency = totalOrgActHours > 0 
    ? Number(((totalOrgEstHours / totalOrgActHours) * 100).toFixed(2)) 
    : (totalOrgEstHours > 0 ? 100 : 0);

  return {
    summary: {
      totalProjects,
      totalTeams,
      totalEmployees,
      pendingReviewsCount,
      projectsAtRisk: delayedTasksCount + blockedTasksCount,
      delayedTasksCount,
      blockedTasksCount
    },
    timeUtilization: {
      totalEstimatedHours: Number(totalOrgEstHours.toFixed(2)),
      totalActualHours: Number(totalOrgActHours.toFixed(2)),
      variance: Number((totalOrgActHours - totalOrgEstHours).toFixed(2)),
      orgEfficiencyPercentage: orgEfficiency
    },
    activeProjects,
    recentActivity: recentAuditLogs
  };
};

const getTeamLeadDashboard = async (teamLeadId) => {
  const teams = await Team.find({ teamLead: teamLeadId }).populate('members', 'name username employeeId designation status');
  const teamIds = teams.map(t => t._id);

  const [projects, todayPlans] = await Promise.all([
    Project.find({ assignedTeam: { $in: teamIds } }),
    getTodayPlansForTeamLead(teamLeadId)
  ]);
  const projectIds = projects.map(p => p._id);

  const tasks = await Task.find({
    $or: [
      { project: { $in: projectIds } },
      { createdBy: teamLeadId }
    ]
  }).populate('assignedTo', 'name username');

  const pendingReviews = tasks.filter(t => t.status === 'Submitted for Review');
  const inProgressTasks = tasks.filter(t => t.status === 'In Progress');
  const blockedTasks = tasks.filter(t => t.status === 'Blocked');
  const completedTasks = tasks.filter(t => t.status === 'Approved');

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  return {
    managedTeams: teams,
    assignedProjects: projects,
    taskStats: {
      totalTasks: tasks.length,
      pendingReviewsCount: pendingReviews.length,
      inProgressCount: inProgressTasks.length,
      blockedCount: blockedTasks.length,
      approvedCount: completedTasks.length
    },
    pendingReviewQueue: pendingReviews,
    todayWorkPlans: todayPlans
  };
};

const getTodayPlansForTeamLead = (teamLeadId) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  return DailyPlan.find({
    teamLead: teamLeadId,
    date: { $gte: today, $lt: tomorrow }
  }).populate('employee', 'name username').populate('tasks.task', 'title status');
};

const getEmployeeDashboard = async (employeeId) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const assignedProjectIds = await getUserAssignedProjectIds(employeeId);

  const [employee, allTasks, performance, activeTimer, todayPlan, timeEntries, assignedProjects, recentWorkUpdates] = await Promise.all([
    User.findById(employeeId).select('-password'),
    Task.find({ assignedTo: employeeId })
      .populate('project', 'name projectId')
      .populate('module', 'name')
      .sort({ updatedAt: -1, createdAt: -1 }),
    calculateEmployeePerformance(employeeId).catch((err) => {
      console.error('Error calculating performance:', err);
      return null;
    }),
    TimeEntry.findOne({ employee: employeeId, status: 'Running' })
      .populate('task', 'title taskId status'),
    DailyPlan.findOne({
      employee: employeeId,
      date: { $gte: today, $lt: tomorrow }
    }).populate('tasks.task', 'title taskId priority status estimatedHours actualHours'),
    TimeEntry.find({
      employee: employeeId,
      startTime: { $gte: today, $lt: tomorrow }
    }),
    assignedProjectIds.length > 0
      ? Project.find({ _id: { $in: assignedProjectIds }, status: { $ne: 'Cancelled' } })
          .select('projectId name developmentStatus status priority deadline')
          .sort({ updatedAt: -1 })
      : Promise.resolve([]),
    WorkUpdate.find({ employee: employeeId })
      .select('updateId date submissionStatus totalHours projectUpdates')
      .sort({ date: -1 })
      .limit(5)
  ]);

  if (!employee) {
    throw new Error('Employee not found');
  }

  // Task Status counts
  const totalTasks = allTasks.length;
  const completedTasks = allTasks.filter((t) => t.status === 'Approved');
  const inProgressTasks = allTasks.filter((t) => t.status === 'In Progress');
  const pendingTasks = allTasks.filter(
    (t) => t.status !== 'Approved' && t.status !== 'In Progress'
  );

  // Overdue count (not completed and dueDate < now)
  const now = new Date();
  const overdueTasks = allTasks.filter(
    (t) => t.status !== 'Approved' && t.dueDate && new Date(t.dueDate) < now
  );

  // Time logging for today (real entries only)
  const rawHoursToday = (timeEntries || []).reduce(
    (sum, e) => sum + (e.durationSeconds || 0) / 3600,
    0
  );
  const hoursLoggedToday = Number(rawHoursToday.toFixed(1));
  const targetHours = 8;
  const hoursProgress = Math.min(100, Math.round((hoursLoggedToday / targetHours) * 100));

  // Distinct projects from real tasks + assigned projects
  const projectMap = {};
  allTasks.forEach((t) => {
    const pName = t.project?.name || 'Unassigned Project';
    projectMap[pName] = (projectMap[pName] || 0) + 1;
  });

  const assignedProjectsCount = assignedProjects.length;

  // Project breakdown for pie chart (real tasks only)
  const projectPalette = ['#00c5b5', '#071c46', '#38bdf8', '#f59e0b', '#10b981', '#6366f1'];
  const projectBreakdown = Object.entries(projectMap).map(([name, count], idx) => ({
    name,
    count,
    percentage: totalTasks > 0 ? Math.round((count / totalTasks) * 100) : 0,
    color: projectPalette[idx % projectPalette.length]
  }));

  // Daily Completion Trend (Past 7 days, real data only)
  const dailyTrend = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dayLabel = d.toLocaleDateString('en-US', { day: '2-digit', month: 'short' });
    const dayName = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    const dStart = new Date(d);
    dStart.setHours(0, 0, 0, 0);
    const dEnd = new Date(d);
    dEnd.setHours(23, 59, 59, 999);

    const dayCompleted = allTasks.filter(
      (t) =>
        t.status === 'Approved' &&
        t.updatedAt &&
        t.updatedAt >= dStart &&
        t.updatedAt <= dEnd
    ).length;

    const dayPending = allTasks.filter(
      (t) =>
        t.status !== 'Approved' &&
        t.createdAt &&
        t.createdAt <= dEnd
    ).length;

    dailyTrend.push({
      date: dayLabel,
      shortDate: dayName,
      completed: dayCompleted,
      pending: dayPending
    });
  }

  // Format recent tasks (real tasks only)
  const recentTasks = allTasks.slice(0, 6).map((t) => ({
    _id: t._id,
    taskId: t.taskId,
    title: t.title,
    project: t.project?.name || 'General',
    priority: t.priority || 'Medium',
    dueDate: t.dueDate || null,
    status: t.status === 'Approved' ? 'Completed' : t.status,
    rawStatus: t.status
  }));

  // Format upcoming tasks (real tasks only)
  const upcomingTasks = allTasks
    .filter((t) => t.status !== 'Approved')
    .slice(0, 5)
    .map((t) => ({
      _id: t._id,
      taskId: t.taskId,
      title: t.title,
      project: t.project?.name || 'General',
      priority: t.priority || 'Medium',
      dueDate: t.dueDate || null,
      status: t.status
    }));

  const completedPct = totalTasks > 0 ? Math.round((completedTasks.length / totalTasks) * 100) : 0;
  const inProgressPct = totalTasks > 0 ? Math.round((inProgressTasks.length / totalTasks) * 100) : 0;
  const pendingPct = totalTasks > 0 ? Math.max(0, 100 - completedPct - inProgressPct) : 0;

  return {
    employeeProfile: {
      _id: employee._id,
      name: employee.name,
      username: employee.username,
      role: (employee.role || 'employee').toUpperCase(),
      email: employee.email || '',
      department: employee.department || 'Engineering',
      designation: employee.designation || 'Software Engineer',
      joiningDate: employee.joiningDate
    },
    metrics: {
      myTasksCount: totalTasks,
      overdueTasksCount: overdueTasks.length,
      hoursLoggedToday,
      targetHours,
      hoursProgress,
      assignedProjectsCount,
      workUpdatesCount: recentWorkUpdates.length,
      performanceScore: Math.round(performance?.performanceScore || 0),
      todayDateFormatted: new Intl.DateTimeFormat('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(new Date())
    },
    taskStatusOverview: {
      total: totalTasks,
      completed: {
        count: completedTasks.length,
        percentage: completedPct,
        color: '#00c5b5',
        label: 'Completed'
      },
      inProgress: {
        count: inProgressTasks.length,
        percentage: inProgressPct,
        color: '#3b82f6',
        label: 'In Progress'
      },
      pending: {
        count: pendingTasks.length,
        percentage: pendingPct,
        color: '#f59e0b',
        label: 'Pending'
      }
    },
    dailyTrend,
    projectBreakdown,
    recentTasks,
    upcomingTasks,
    assignedProjects,
    recentWorkUpdates,
    assignedTasks: allTasks,
    activeTimer,
    performanceProfile: performance,
    todayWorkPlan: todayPlan
  };
};

module.exports = {
  getSuperiorDashboard,
  getTeamLeadDashboard,
  getEmployeeDashboard
};
