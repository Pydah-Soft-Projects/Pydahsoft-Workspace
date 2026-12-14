const Project = require('../models/Project');
const Team = require('../models/Team');
const Module = require('../models/Module');
const Task = require('../models/Task');
const { recalculateProjectProgress } = require('../services/progressService');
const { logAudit } = require('../services/auditService');
const { generateNextId } = require('../utils/idGenerator');
const {
  normalizeDeveloperIds,
  getUserAssignedProjectIds
} = require('../utils/projectAccess');

const populateProjectQuery = (query) =>
  query
    .populate({
      path: 'assignedTeam',
      select: 'name teamLead members',
      populate: [
        { path: 'teamLead', select: 'name username employeeId designation role' },
        { path: 'members', select: 'name username employeeId designation role' }
      ]
    })
    .populate('assignedDeveloper', 'name username employeeId designation role')
    .populate('assignedDevelopers', 'name username employeeId designation role')
    .populate('memberStatuses.user', 'name username employeeId designation role')
    .populate('createdBy', 'name username');

const createProject = async (req, res) => {
  try {
    const {
      name,
      description,
      client,
      assignedTeam,
      assignedDeveloper,
      assignedDevelopers,
      startDate,
      deadline,
      priority,
      projectId
    } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: { message: 'Project name is required' }
      });
    }

    const existingName = await Project.findOne({
      name: { $regex: `^${name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' }
    });
    if (existingName) {
      return res.status(400).json({
        success: false,
        error: { message: `A project named '${name.trim()}' already exists` }
      });
    }

    const generatedProjectId = projectId || (await generateNextId(Project, 'projectId', 'PRJ', 3, '-'));

    const cleanTeam = assignedTeam || null;
    const cleanDevs = normalizeDeveloperIds(assignedDevelopers, assignedDeveloper);
    const primaryDev = cleanDevs[0] || null;

    const project = await Project.create({
      projectId: generatedProjectId,
      name: name.trim(),
      description: description || '',
      client: client || 'Internal',
      assignedTeam: cleanTeam,
      assignedDeveloper: primaryDev,
      assignedDevelopers: cleanDevs,
      developmentStatus: 'Started',
      createdBy: req.user._id,
      startDate: startDate || new Date(),
      deadline: deadline || null,
      priority: priority || 'Medium',
      status: 'Not Started',
      progress: 0
    });

    if (cleanTeam) {
      await Team.findByIdAndUpdate(cleanTeam, { $addToSet: { projects: project._id } });
    }

    const populatedProject = await populateProjectQuery(Project.findById(project._id));

    await logAudit({
      entityType: 'Project',
      entityId: project._id,
      action: 'CREATE_PROJECT',
      performedBy: req.user._id,
      details: { projectName: project.name }
    });

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: populatedProject
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error creating project' }
    });
  }
};

const getProjects = async (req, res) => {
  try {
    const { status, priority } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    if (!['superadmin', 'superior', 'manager'].includes(req.user.role)) {
      const assignedProjectIds = await getUserAssignedProjectIds(req.user._id);
      filter._id = { $in: assignedProjectIds };
    }

    const projects = await populateProjectQuery(Project.find(filter).sort({ createdAt: -1 }));

    res.status(200).json({
      success: true,
      data: projects,
      message: 'Projects retrieved'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error fetching projects' }
    });
  }
};

const getProjectById = async (req, res) => {
  try {
    const { id } = req.params;

    await recalculateProjectProgress(id);

    const project = await Project.findById(id)
      .populate({
        path: 'assignedTeam',
        populate: [
          { path: 'teamLead', select: 'name username email employeeId designation role' },
          { path: 'members', select: 'name username email employeeId designation role' }
        ]
      })
      .populate('assignedDeveloper', 'name username employeeId designation role')
      .populate('assignedDevelopers', 'name username employeeId designation role')
      .populate('createdBy', 'name username');

    if (!project) {
      return res.status(404).json({
        success: false,
        error: { message: 'Project not found' }
      });
    }

    const modules = await Module.find({ project: id })
      .populate('assignedTeam', 'name')
      .populate('assignedDeveloper', 'name username')
      .populate('assignedDevelopers', 'name username');
    const tasks = await Task.find({ project: id }).populate('assignedTo', 'name username');

    res.status(200).json({
      success: true,
      data: {
        project,
        modules,
        tasks
      },
      message: 'Project details retrieved'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error fetching project details' }
    });
  }
};

const updateProject = async (req, res) => {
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

    const oldProject = await Project.findById(id);
    if (!oldProject) {
      return res.status(404).json({
        success: false,
        error: { message: 'Project not found' }
      });
    }

    const project = await populateProjectQuery(
      Project.findByIdAndUpdate(id, updateData, { new: true })
    );

    if (updateData.assignedTeam !== undefined && String(updateData.assignedTeam || '') !== String(oldProject.assignedTeam || '')) {
      if (oldProject.assignedTeam) {
        await Team.findByIdAndUpdate(oldProject.assignedTeam, { $pull: { projects: id } });
      }
      if (updateData.assignedTeam) {
        await Team.findByIdAndUpdate(updateData.assignedTeam, { $addToSet: { projects: id } });
      }
    }

    await logAudit({
      entityType: 'Project',
      entityId: project._id,
      action: 'UPDATE_PROJECT',
      performedBy: req.user._id,
      details: updateData
    });

    res.status(200).json({
      success: true,
      data: project,
      message: 'Project updated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error updating project' }
    });
  }
};

const deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    const project = await Project.findByIdAndDelete(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        error: { message: 'Project not found' }
      });
    }

    await Module.deleteMany({ project: id });
    await Task.deleteMany({ project: id });

    await logAudit({
      entityType: 'Project',
      entityId: id,
      action: 'DELETE_PROJECT',
      performedBy: req.user._id
    });

    res.status(200).json({
      success: true,
      message: 'Project and associated modules deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message || 'Error deleting project' }
    });
  }
};

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject
};
