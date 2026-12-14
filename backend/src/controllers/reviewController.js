const Task = require('../models/Task');
const TaskReview = require('../models/TaskReview');
const Remark = require('../models/Remark');
const Attachment = require('../models/Attachment');
const WorkUpdate = require('../models/WorkUpdate');
const Project = require('../models/Project');
const Module = require('../models/Module');
const Team = require('../models/Team');
const { stopTracking } = require('../services/timeService');
const { recalculateModuleProgress, recalculateProjectProgress } = require('../services/progressService');
const { calculateEmployeePerformance } = require('../services/performanceService');
const { logAudit } = require('../services/auditService');
const { getUserAssignedProjectIds } = require('../utils/projectAccess');

const submitTaskForReview = async (req, res) => {
  try {
    const { taskId, remarks, attachments } = req.body;

    if (!taskId) {
      return res.status(400).json({
        success: false,
        error: { message: 'taskId is required' }
      });
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        error: { message: 'Task not found' }
      });
    }

    if (req.user.role === 'employee' && String(task.assignedTo) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: { message: 'You can only submit your assigned tasks' }
      });
    }

    // Stop active time tracking if running
    try {
      await stopTracking(taskId, req.user._id);
    } catch (err) {
      // Ignore if no active timer
    }

    task.status = 'Submitted for Review';
    if (remarks) {
      task.remarks = remarks;
    }
    await task.save();

    if (remarks) {
      await Remark.create({
        task: taskId,
        user: req.user._id,
        comment: remarks,
        type: 'Submission'
      });
    }

    if (attachments && Array.isArray(attachments)) {
      for (const att of attachments) {
        if (att.fileName && att.fileUrl) {
          await Attachment.create({
            task: taskId,
            user: req.user._id,
            fileName: att.fileName,
            fileUrl: att.fileUrl,
            fileType: att.fileType || 'document'
          });
        }
      }
    }

    await logAudit({
      entityType: 'Task',
      entityId: taskId,
      action: 'SUBMIT_TASK_REVIEW',
      performedBy: req.user._id,
      details: { remarks }
    });

    const populatedTask = await Task.findById(taskId)
      .populate('assignedTo', 'name username')
      .populate('module', 'name moduleId')
      .populate('project', 'name projectId');

    res.status(200).json({
      success: true,
      message: 'Task submitted for review successfully',
      data: populatedTask
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error submitting task for review' }
    });
  }
};

const approveTask = async (req, res) => {
  try {
    const { taskId, comments } = req.body;

    if (!taskId) {
      return res.status(400).json({
        success: false,
        error: { message: 'taskId is required' }
      });
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        error: { message: 'Task not found' }
      });
    }

    const previousStatus = task.status;
    task.status = 'Approved';
    await task.save();

    const review = await TaskReview.create({
      task: taskId,
      reviewer: req.user._id,
      submitter: task.assignedTo,
      status: 'Approved',
      comments: comments || 'Task approved cleanly'
    });

    if (comments) {
      await Remark.create({
        task: taskId,
        user: req.user._id,
        comment: comments,
        type: 'Review'
      });
    }

    // Automatically recalculate Module Progress and Project Progress
    if (task.module) {
      await recalculateModuleProgress(task.module);
    } else if (task.project) {
      await recalculateProjectProgress(task.project);
    }

    // Recalculate employee performance metrics
    await calculateEmployeePerformance(task.assignedTo);

    await logAudit({
      entityType: 'Task',
      entityId: taskId,
      action: 'APPROVE_TASK',
      performedBy: req.user._id,
      details: { previousStatus, comments }
    });

    res.status(200).json({
      success: true,
      message: 'Task approved successfully. Module and project progress updated.',
      data: {
        task,
        review
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error approving task' }
    });
  }
};

const rejectTask = async (req, res) => {
  try {
    const { taskId, comments } = req.body;

    if (!taskId || !comments) {
      return res.status(400).json({
        success: false,
        error: { message: 'taskId and rejection comments are required' }
      });
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        error: { message: 'Task not found' }
      });
    }

    task.status = 'Rejected';
    task.remarks = `[Rejected]: ${comments}`;
    await task.save();

    const review = await TaskReview.create({
      task: taskId,
      reviewer: req.user._id,
      submitter: task.assignedTo,
      status: 'Rejected',
      comments
    });

    await Remark.create({
      task: taskId,
      user: req.user._id,
      comment: `[Task Rejected - Rework Required]: ${comments}`,
      type: 'Review'
    });

    // Recalculate performance metrics (rejection count update)
    await calculateEmployeePerformance(task.assignedTo);

    await logAudit({
      entityType: 'Task',
      entityId: taskId,
      action: 'REJECT_TASK',
      performedBy: req.user._id,
      details: { comments }
    });

    res.status(200).json({
      success: true,
      message: 'Task rejected and returned for rework',
      data: {
        task,
        review
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error rejecting task' }
    });
  }
};

const getPendingReviews = async (req, res) => {
  try {
    const ledTeams = await Team.find({ teamLead: req.user._id }).select('_id members');
    const isUserTeamLead = req.user.role === 'teamlead' || ledTeams.length > 0;
    const isAdminOrLead = ['superadmin', 'superior', 'manager', 'teamlead'].includes(req.user.role) || isUserTeamLead;
    const assignedProjectIds = isAdminOrLead ? null : await getUserAssignedProjectIds(req.user._id);
    const ledMemberIds = ledTeams.flatMap((t) => t.members || []);

    const taskFilter = { status: 'Submitted for Review' };
    const workUpdateFilter = { submissionStatus: { $in: ['Submitted', 'TL Verified', 'Verified', 'Needs Revision', 'Rejected'] } };
    const projectFilter = { status: { $ne: 'Cancelled' } };
    const moduleFilter = {};

    if (!isAdminOrLead) {
      taskFilter.$or = [
        { assignedTo: req.user._id },
        ...(assignedProjectIds.length > 0 ? [{ project: { $in: assignedProjectIds } }] : [])
      ];
      workUpdateFilter.$or = [
        { employee: req.user._id },
        ...(assignedProjectIds.length > 0 ? [{ 'projectUpdates.project': { $in: assignedProjectIds } }] : [])
      ];
      projectFilter._id = { $in: assignedProjectIds };
      moduleFilter.project = { $in: assignedProjectIds };
    } else if (isUserTeamLead && !['superadmin', 'superior', 'manager'].includes(req.user.role)) {
      const teamProjectIds = await getUserAssignedProjectIds(req.user._id);
      workUpdateFilter.$or = [
        { employee: { $in: [...ledMemberIds, req.user._id] } },
        ...(teamProjectIds.length > 0 ? [{ 'projectUpdates.project': { $in: teamProjectIds } }] : [])
      ];
    }

    const [pendingTasks, pendingWorkUpdates, projects, modules] = await Promise.all([
      Task.find(taskFilter)
        .populate('assignedTo', 'name username employeeId designation')
        .populate('createdBy', 'name username')
        .populate('module', 'name moduleId developmentStatus')
        .populate('project', 'name projectId developmentStatus')
        .sort({ updatedAt: -1 }),
      WorkUpdate.find(workUpdateFilter)
        .populate('employee', 'name username employeeId designation role')
        .populate('verifiedBy', 'name username designation role')
        .populate('projectUpdates.verifiedBy', 'name username designation role')
        .populate('projectUpdates.project', 'name projectId developmentStatus status')
        .populate('projectUpdates.module', 'name moduleId developmentStatus status')
        .sort({ date: -1, updatedAt: -1 })
        .limit(30),
      Project.find(projectFilter)
        .populate('assignedDeveloper', 'name username employeeId role')
        .populate('assignedDevelopers', 'name username employeeId role')
        .populate({
          path: 'assignedTeam',
          select: 'name teamLead members',
          populate: [
            { path: 'teamLead', select: 'name username role' },
            { path: 'members', select: 'name username role' }
          ]
        })
        .select('projectId name developmentStatus status assignedDeveloper assignedDevelopers assignedTeam updatedAt')
        .sort({ updatedAt: -1 }),
      Module.find(moduleFilter)
        .populate('project', 'name projectId')
        .populate('assignedDeveloper', 'name username employeeId role')
        .populate('assignedDevelopers', 'name username employeeId role')
        .populate({
          path: 'assignedTeam',
          select: 'name teamLead members',
          populate: [
            { path: 'teamLead', select: 'name username role' },
            { path: 'members', select: 'name username role' }
          ]
        })
        .select('moduleId name project developmentStatus status assignedDeveloper assignedDevelopers assignedTeam updatedAt')
        .sort({ updatedAt: -1 })
    ]);

    res.status(200).json({
      success: true,
      data: pendingTasks,
      workUpdates: pendingWorkUpdates,
      projects,
      modules,
      isUserTeamLead,
      message: 'Pending approvals and employee statuses retrieved'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error fetching pending reviews' }
    });
  }
};

module.exports = {
  submitTaskForReview,
  approveTask,
  rejectTask,
  getPendingReviews
};
