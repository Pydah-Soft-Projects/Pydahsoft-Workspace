const Module = require('../models/Module');
const Task = require('../models/Task');
const Team = require('../models/Team');
const { recalculateModuleProgress, recalculateProjectProgress } = require('../services/progressService');
const { logAudit } = require('../services/auditService');
const { generateNextId } = require('../utils/idGenerator');
const {
  normalizeDeveloperIds,
  getUserAssignedModuleIds
} = require('../utils/projectAccess');

const populateModuleQuery = (query) =>
  query
    .populate('project', 'name projectId status developmentStatus assignedTeam assignedDeveloper assignedDevelopers')
    .populate('assignedDeveloper', 'name username employeeId designation role')
    .populate('assignedDevelopers', 'name username employeeId designation role')
    .populate('memberStatuses.user', 'name username employeeId designation role')
    .populate({
      path: 'assignedTeam',
      select: 'name teamId teamLead members',
      populate: [
        { path: 'teamLead', select: 'name username email employeeId' },
        { path: 'members', select: 'name username email employeeId' }
      ]
    });

const createModule = async (req, res) => {
  try {
    const {
      name,
      description,
      project,
      assignedTeam,
      assignedDeveloper,
      assignedDevelopers,
      startDate,
      expectedCompletionDate,
      estimatedHours,
      moduleId
    } = req.body;

    if (!name || !project) {
      return res.status(400).json({
        success: false,
        error: { message: 'Module name and associated project are required' }
      });
    }

    const existingMod = await Module.findOne({
      project,
      name: { $regex: `^${name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' }
    });
    if (existingMod) {
      return res.status(400).json({
        success: false,
        error: { message: `Module '${name.trim()}' already exists in this project` }
      });
    }

    const generatedModuleId = moduleId || (await generateNextId(Module, 'moduleId', 'MOD', 3, '-'));

    const cleanTeam = assignedTeam || null;
    const cleanDevs = normalizeDeveloperIds(assignedDevelopers, assignedDeveloper);
    const primaryDev = cleanDevs[0] || null;

    const moduleDoc = await Module.create({
      moduleId: generatedModuleId,
      name: name.trim(),
      description: description || '',
      project,
      assignedTeam: cleanTeam,
      assignedDeveloper: primaryDev,
      assignedDevelopers: cleanDevs,
      developmentStatus: 'Started',
      createdBy: req.user._id,
      startDate: startDate || new Date(),
      expectedCompletionDate: expectedCompletionDate || null,
      estimatedHours: estimatedHours || 0,
      actualHours: 0,
      status: 'Not Started',
      progress: 0
    });

    if (cleanTeam) {
      await Team.findByIdAndUpdate(cleanTeam, { $addToSet: { assignedModules: moduleDoc._id } });
    }

    const populatedModule = await populateModuleQuery(Module.findById(moduleDoc._id));

    await recalculateProjectProgress(project);

    await logAudit({
      entityType: 'Module',
      entityId: moduleDoc._id,
      action: 'CREATE_MODULE',
      performedBy: req.user._id,
      details: { moduleName: moduleDoc.name, projectId: project, assignedTeam: cleanTeam }
    });

    res.status(201).json({
      success: true,
      message: 'Module created successfully',
      data: populatedModule
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error creating module' }
    });
  }
};

const assignTeamToModule = async (req, res) => {
  try {
    const { id } = req.params;
    const { teamId, assignedDeveloper, assignedDevelopers } = req.body;

    const moduleDoc = await Module.findById(id);
    if (!moduleDoc) {
      return res.status(404).json({
        success: false,
        error: { message: 'Module not found' }
      });
    }

    if (teamId !== undefined) {
      if (moduleDoc.assignedTeam) {
        await Team.findByIdAndUpdate(moduleDoc.assignedTeam, { $pull: { assignedModules: moduleDoc._id } });
      }
      moduleDoc.assignedTeam = teamId || null;
      if (teamId) {
        await Team.findByIdAndUpdate(teamId, { $addToSet: { assignedModules: moduleDoc._id } });
      }
    }

    if (assignedDevelopers !== undefined || assignedDeveloper !== undefined) {
      const normalized = normalizeDeveloperIds(assignedDevelopers, assignedDeveloper);
      moduleDoc.assignedDevelopers = normalized;
      moduleDoc.assignedDeveloper = normalized[0] || null;
    }

    await moduleDoc.save();

    const updatedModule = await populateModuleQuery(Module.findById(moduleDoc._id));

    await logAudit({
      entityType: 'Module',
      entityId: moduleDoc._id,
      action: 'ASSIGN_MODULE_TO_TEAM',
      performedBy: req.user._id,
      details: { teamId, assignedDevelopers: moduleDoc.assignedDevelopers }
    });

    res.status(200).json({
      success: true,
      data: updatedModule,
      message: 'Module assignment updated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error assigning module' }
    });
  }
};

const getModules = async (req, res) => {
  try {
    const { project, status, teamId } = req.query;
    const filter = {};
    if (project) filter.project = project;
    if (status) filter.status = status;
    if (teamId) filter.assignedTeam = teamId;

    if (!['superadmin', 'superior', 'manager'].includes(req.user.role)) {
      const assignedModuleIds = await getUserAssignedModuleIds(req.user._id);
      filter._id = { $in: assignedModuleIds };
    }

    const modules = await populateModuleQuery(Module.find(filter).sort({ createdAt: -1 }));

    res.status(200).json({
      success: true,
      data: modules,
      message: 'Modules retrieved'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error fetching modules' }
    });
  }
};

const getModuleById = async (req, res) => {
  try {
    const { id } = req.params;

    await recalculateModuleProgress(id);

    const moduleDoc = await populateModuleQuery(Module.findById(id));

    if (!moduleDoc) {
      return res.status(404).json({
        success: false,
        error: { message: 'Module not found' }
      });
    }

    const tasks = await Task.find({ module: id }).populate('assignedTo', 'name username');

    res.status(200).json({
      success: true,
      data: {
        module: moduleDoc,
        tasks
      },
      message: 'Module details retrieved'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error fetching module details' }
    });
  }
};

const updateModule = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };
    delete updateData.progress;
    delete updateData.developmentStatus;
    if (updateData.assignedTeam === '') updateData.assignedTeam = null;
    if (
      updateData.assignedDevelopers !== undefined ||
      updateData.assignedDeveloper !== undefined
    ) {
      const normalized = normalizeDeveloperIds(
        updateData.assignedDevelopers,
        updateData.assignedDeveloper === '' ? null : updateData.assignedDeveloper
      );
      updateData.assignedDevelopers = normalized;
      updateData.assignedDeveloper = normalized[0] || null;
    }

    const oldModule = await Module.findById(id);
    if (!oldModule) {
      return res.status(404).json({
        success: false,
        error: { message: 'Module not found' }
      });
    }

    const moduleDoc = await populateModuleQuery(
      Module.findByIdAndUpdate(id, updateData, { new: true })
    );

    if (
      updateData.assignedTeam !== undefined &&
      String(updateData.assignedTeam || '') !== String(oldModule.assignedTeam || '')
    ) {
      if (oldModule.assignedTeam) {
        await Team.findByIdAndUpdate(oldModule.assignedTeam, { $pull: { assignedModules: id } });
      }
      if (updateData.assignedTeam) {
        await Team.findByIdAndUpdate(updateData.assignedTeam, { $addToSet: { assignedModules: id } });
      }
    }

    await recalculateModuleProgress(id);

    await logAudit({
      entityType: 'Module',
      entityId: moduleDoc._id,
      action: 'UPDATE_MODULE',
      performedBy: req.user._id,
      details: updateData
    });

    res.status(200).json({
      success: true,
      data: moduleDoc,
      message: 'Module updated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error updating module' }
    });
  }
};

const deleteModule = async (req, res) => {
  try {
    const { id } = req.params;
    const moduleDoc = await Module.findById(id);
    if (!moduleDoc) {
      return res.status(404).json({
        success: false,
        error: { message: 'Module not found' }
      });
    }

    const projectId = moduleDoc.project;

    if (moduleDoc.assignedTeam) {
      await Team.findByIdAndUpdate(moduleDoc.assignedTeam, { $pull: { assignedModules: moduleDoc._id } });
    }

    await Task.deleteMany({ module: id });
    await Module.findByIdAndDelete(id);

    if (projectId) {
      try {
        await recalculateProjectProgress(projectId);
      } catch (err) {
        console.error('[Progress Recalc Warning]:', err.message);
      }
    }

    await logAudit({
      entityType: 'Module',
      entityId: id,
      action: 'DELETE_MODULE',
      performedBy: req.user ? req.user._id : null
    });

    res.status(200).json({
      success: true,
      message: 'Module and associated tasks deleted successfully'
    });
  } catch (error) {
    console.error('[deleteModule error]:', error);
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error deleting module' }
    });
  }
};

module.exports = {
  createModule,
  assignTeamToModule,
  getModules,
  getModuleById,
  updateModule,
  deleteModule
};
