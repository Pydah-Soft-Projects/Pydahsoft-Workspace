const DailyPlan = require('../models/DailyPlan');
const Task = require('../models/Task');
const Module = require('../models/Module');
const Project = require('../models/Project');
const { recalculateModuleProgress } = require('../services/progressService');
const { logAudit } = require('../services/auditService');
const { generateNextId } = require('../utils/idGenerator');

const populatePlanQuery = (query) =>
  query
    .populate('employee', 'name username employeeId designation department role')
    .populate('teamLead', 'name username')
    .populate({
      path: 'tasks.task',
      select: 'title taskId priority status estimatedHours actualHours project module',
      populate: [
        { path: 'project', select: 'name projectId' },
        { path: 'module', select: 'name moduleId' }
      ]
    });

const createDailyPlan = async (req, res) => {
  try {
    const {
      date,
      employee,
      tasks,
      planId,
      newTaskTitle,
      projectId,
      moduleId,
      plannedHours,
      priority
    } = req.body;

    const targetEmployee = employee || req.user._id;
    if (!date || !targetEmployee) {
      return res.status(400).json({
        success: false,
        error: { message: 'Date and employee are required' }
      });
    }

    let planTasks = Array.isArray(tasks) ? [...tasks] : [];

    // Support inline task creation directly inside Daily Work Plan
    if (newTaskTitle && newTaskTitle.trim()) {
      let parentModule = null;
      if (moduleId && moduleId !== '__AUTO__') {
        parentModule = await Module.findById(moduleId);
      } else if (projectId) {
        parentModule = await Module.findOne({ project: projectId });
        if (!parentModule) {
          const projDoc = await Project.findById(projectId);
          if (!projDoc) {
            return res.status(404).json({
              success: false,
              error: { message: 'Selected project not found' }
            });
          }
          const modCode = await generateNextId(Module, 'moduleId', 'MOD', 3, '-');
          parentModule = await Module.create({
            moduleId: modCode,
            name: `${projDoc.name} Core`,
            description: `Core module for ${projDoc.name}`,
            project: projDoc._id,
            assignedTeam: projDoc.assignedTeam || null,
            createdBy: req.user._id,
            estimatedHours: Number(plannedHours) || 4,
            status: 'In Progress'
          });
        }
      }

      if (!parentModule) {
        return res.status(400).json({
          success: false,
          error: { message: 'Please select a project or module for the new task' }
        });
      }

      const newTaskCode = await generateNextId(Task, 'taskId', 'TSK', 4, '-');
      const createdTask = await Task.create({
        taskId: newTaskCode,
        title: newTaskTitle.trim(),
        module: parentModule._id,
        project: parentModule.project,
        team: parentModule.assignedTeam || null,
        assignedTo: targetEmployee,
        createdBy: req.user._id,
        priority: priority || 'Medium',
        startDate: new Date(date),
        dueDate: new Date(date),
        estimatedHours: Number(plannedHours) || 4,
        actualHours: 0,
        status: 'Not Started'
      });

      await recalculateModuleProgress(parentModule._id);

      planTasks.push({
        task: createdTask._id,
        plannedHours: Number(plannedHours) || 4,
        priority: priority || 'Medium',
        status: 'Pending'
      });
    }

    if (planTasks.length === 0) {
      return res.status(400).json({
        success: false,
        error: { message: 'At least one task is required for a daily work plan' }
      });
    }

    // Ensure referenced tasks are assigned to target employee
    for (const item of planTasks) {
      if (item.task) {
        await Task.findByIdAndUpdate(item.task, { assignedTo: targetEmployee });
      }
    }

    // Normalize calendar date range to merge into existing same-day plan instead of duplicating
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);

    let plan = await DailyPlan.findOne({
      employee: targetEmployee,
      date: { $gte: dayStart, $lt: dayEnd }
    });

    if (plan) {
      const existingMap = new Map(plan.tasks.map((t) => [String(t.task), t]));
      for (const incoming of planTasks) {
        const key = String(incoming.task);
        if (existingMap.has(key)) {
          const entry = existingMap.get(key);
          entry.plannedHours = incoming.plannedHours ?? entry.plannedHours;
          entry.priority = incoming.priority || entry.priority;
        } else {
          plan.tasks.push({
            task: incoming.task,
            plannedHours: Number(incoming.plannedHours) || 4,
            priority: incoming.priority || 'Medium',
            status: incoming.status || 'Pending'
          });
        }
      }
      await plan.save();
    } else {
      const generatedPlanId = planId || (await generateNextId(DailyPlan, 'planId', 'DPL', 4, '-'));
      plan = await DailyPlan.create({
        planId: generatedPlanId,
        date: dayStart,
        teamLead: req.user._id,
        employee: targetEmployee,
        tasks: planTasks
      });
    }

    const populatedPlan = await populatePlanQuery(DailyPlan.findById(plan._id));

    await logAudit({
      entityType: 'DailyPlan',
      entityId: plan._id,
      action: 'CREATE_DAILY_PLAN',
      performedBy: req.user._id,
      details: { employee: targetEmployee, date }
    });

    res.status(201).json({
      success: true,
      message: 'Daily work plan saved successfully',
      data: populatedPlan
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error creating daily plan' }
    });
  }
};

const getDailyPlans = async (req, res) => {
  try {
    const { date, employee, teamLead } = req.query;
    const filter = {};

    if (employee) filter.employee = employee;
    if (teamLead) filter.teamLead = teamLead;
    if (date) {
      const targetDate = new Date(date);
      targetDate.setHours(0, 0, 0, 0);
      const nextDate = new Date(targetDate);
      nextDate.setDate(nextDate.getDate() + 1);
      filter.date = { $gte: targetDate, $lt: nextDate };
    }

    if (req.user.role === 'employee') {
      filter.employee = req.user._id;
    }

    const plans = await populatePlanQuery(DailyPlan.find(filter).sort({ date: -1, updatedAt: -1 }));

    res.status(200).json({
      success: true,
      data: plans,
      message: 'Daily work plans retrieved'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error fetching daily plans' }
    });
  }
};

const getDailyPlanById = async (req, res) => {
  try {
    const { id } = req.params;
    const plan = await populatePlanQuery(DailyPlan.findById(id));

    if (!plan) {
      return res.status(404).json({
        success: false,
        error: { message: 'Daily plan not found' }
      });
    }

    res.status(200).json({
      success: true,
      data: plan,
      message: 'Daily plan details retrieved'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error fetching daily plan' }
    });
  }
};

const updateDailyPlan = async (req, res) => {
  try {
    const { id } = req.params;
    const plan = await populatePlanQuery(DailyPlan.findByIdAndUpdate(id, req.body, { new: true }));

    if (!plan) {
      return res.status(404).json({
        success: false,
        error: { message: 'Daily plan not found' }
      });
    }

    await logAudit({
      entityType: 'DailyPlan',
      entityId: plan._id,
      action: 'UPDATE_DAILY_PLAN',
      performedBy: req.user._id
    });

    res.status(200).json({
      success: true,
      data: plan,
      message: 'Daily plan updated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error updating daily plan' }
    });
  }
};

const updateDailyPlanItemStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { taskId, status } = req.body;

    const plan = await DailyPlan.findById(id);
    if (!plan) {
      return res.status(404).json({
        success: false,
        error: { message: 'Daily plan not found' }
      });
    }

    const isOwner = String(plan.employee) === String(req.user._id);
    const isPrivileged = ['superadmin', 'superior', 'manager', 'teamlead'].includes(
      (req.user.role || '').toLowerCase()
    );
    if (!isOwner && !isPrivileged) {
      return res.status(403).json({
        success: false,
        error: { message: 'Not authorized to update this plan' }
      });
    }

    const item = plan.tasks.find(
      (t) => String(t.task) === String(taskId) || String(t._id) === String(taskId)
    );
    if (!item) {
      return res.status(404).json({
        success: false,
        error: { message: 'Task item not found in daily plan' }
      });
    }

    item.status = status;
    await plan.save();

    if (item.task) {
      const taskDoc = await Task.findById(item.task);
      if (taskDoc) {
        if (status === 'In Progress' && taskDoc.status !== 'Approved') {
          taskDoc.status = 'In Progress';
          await taskDoc.save();
        } else if (status === 'Completed') {
          taskDoc.status = isPrivileged ? 'Approved' : 'Submitted for Review';
          await taskDoc.save();
          if (taskDoc.module) await recalculateModuleProgress(taskDoc.module);
        } else if (status === 'Pending' && taskDoc.status !== 'Approved') {
          taskDoc.status = 'Not Started';
          await taskDoc.save();
        }
      }
    }

    const populated = await populatePlanQuery(DailyPlan.findById(plan._id));
    res.status(200).json({
      success: true,
      data: populated,
      message: 'Plan item status updated'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error updating plan item status' }
    });
  }
};

const deleteDailyPlan = async (req, res) => {
  try {
    const { id } = req.params;
    const plan = await DailyPlan.findByIdAndDelete(id);
    if (!plan) {
      return res.status(404).json({
        success: false,
        error: { message: 'Daily plan not found' }
      });
    }

    await logAudit({
      entityType: 'DailyPlan',
      entityId: id,
      action: 'DELETE_DAILY_PLAN',
      performedBy: req.user._id
    });

    res.status(200).json({
      success: true,
      message: 'Daily plan deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error deleting daily plan' }
    });
  }
};

module.exports = {
  createDailyPlan,
  getDailyPlans,
  getDailyPlanById,
  updateDailyPlan,
  updateDailyPlanItemStatus,
  deleteDailyPlan
};
