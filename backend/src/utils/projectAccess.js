const Project = require('../models/Project');
const Module = require('../models/Module');
const Team = require('../models/Team');

/**
 * Normalize assigned developers from both `assignedDevelopers` array and legacy `assignedDeveloper`.
 */
function normalizeDeveloperIds(assignedDevelopers, assignedDeveloper) {
  const ids = new Set();
  if (Array.isArray(assignedDevelopers)) {
    assignedDevelopers.forEach((id) => {
      if (id) ids.add(String(id._id || id));
    });
  }
  if (assignedDeveloper) {
    ids.add(String(assignedDeveloper._id || assignedDeveloper));
  }
  return Array.from(ids);
}

/**
 * Find all team IDs (and team docs) where userId is teamLead or in members.
 */
async function getUserTeams(userId) {
  return Team.find({
    $or: [{ teamLead: userId }, { members: userId }]
  }).select('_id projects assignedModules teamLead members');
}

/**
 * Find all project ObjectIds assigned to userId directly, via team, or via assigned module.
 */
async function getUserAssignedProjectIds(userId) {
  const userIdStr = String(userId);
  const myTeams = await getUserTeams(userId);
  const myTeamIds = myTeams.map((t) => t._id);

  const projectIdSet = new Set();
  const teamModuleIds = [];

  myTeams.forEach((t) => {
    (t.projects || []).forEach((pId) => {
      if (pId) projectIdSet.add(String(pId));
    });
    (t.assignedModules || []).forEach((mId) => {
      if (mId) teamModuleIds.push(mId);
    });
  });

  const [directProjects, assignedModules] = await Promise.all([
    Project.find({
      $or: [
        { assignedDeveloper: userId },
        { assignedDevelopers: userId },
        ...(myTeamIds.length > 0 ? [{ assignedTeam: { $in: myTeamIds } }] : [])
      ]
    }).select('_id'),
    Module.find({
      $or: [
        { assignedDeveloper: userId },
        { assignedDevelopers: userId },
        ...(myTeamIds.length > 0 ? [{ assignedTeam: { $in: myTeamIds } }] : []),
        ...(teamModuleIds.length > 0 ? [{ _id: { $in: teamModuleIds } }] : [])
      ]
    }).select('project')
  ]);

  directProjects.forEach((p) => projectIdSet.add(String(p._id)));
  assignedModules.forEach((m) => {
    if (m.project) projectIdSet.add(String(m.project));
  });

  // Also ensure consistency with userIdStr if ever needed
  void userIdStr;
  return Array.from(projectIdSet);
}

/**
 * Find all module ObjectIds assigned to userId directly, via team, or via assigned project.
 */
async function getUserAssignedModuleIds(userId) {
  const myTeams = await getUserTeams(userId);
  const myTeamIds = myTeams.map((t) => t._id);
  const teamModuleIds = [];

  myTeams.forEach((t) => {
    (t.assignedModules || []).forEach((mId) => {
      if (mId) teamModuleIds.push(mId);
    });
  });

  const assignedProjectIds = await getUserAssignedProjectIds(userId);

  const modules = await Module.find({
    $or: [
      { assignedDeveloper: userId },
      { assignedDevelopers: userId },
      ...(myTeamIds.length > 0 ? [{ assignedTeam: { $in: myTeamIds } }] : []),
      ...(teamModuleIds.length > 0 ? [{ _id: { $in: teamModuleIds } }] : []),
      ...(assignedProjectIds.length > 0 ? [{ project: { $in: assignedProjectIds } }] : [])
    ]
  }).select('_id');

  return modules.map((m) => String(m._id));
}

/**
 * Check whether userId is assigned to projectId (directly, via team, or via module).
 */
async function isUserAssignedToProject(userId, projectId) {
  if (!userId || !projectId) return false;
  const userIdStr = String(userId);
  const project = await Project.findById(projectId)
    .select('assignedDeveloper assignedDevelopers assignedTeam')
    .lean();

  if (!project) return false;

  if (project.assignedDeveloper && String(project.assignedDeveloper) === userIdStr) {
    return true;
  }
  if (
    Array.isArray(project.assignedDevelopers) &&
    project.assignedDevelopers.some((d) => String(d) === userIdStr)
  ) {
    return true;
  }

  const myTeams = await getUserTeams(userId);
  const myTeamIdSet = new Set(myTeams.map((t) => String(t._id)));

  if (project.assignedTeam && myTeamIdSet.has(String(project.assignedTeam))) {
    return true;
  }

  const projectIdStr = String(projectId);
  if (
    myTeams.some(
      (t) =>
        Array.isArray(t.projects) &&
        t.projects.some((p) => String(p) === projectIdStr)
    )
  ) {
    return true;
  }

  // Also allow if user is explicitly assigned to a module under this project
  const myTeamIds = myTeams.map((t) => t._id);
  const moduleMatch = await Module.exists({
    project: projectId,
    $or: [
      { assignedDeveloper: userId },
      { assignedDevelopers: userId },
      ...(myTeamIds.length > 0 ? [{ assignedTeam: { $in: myTeamIds } }] : [])
    ]
  });

  return Boolean(moduleMatch);
}

/**
 * Check whether userId is assigned to moduleDoc (directly, via team, or via parent project).
 */
async function isUserAssignedToModule(userId, moduleDoc) {
  if (!userId || !moduleDoc) return false;
  const userIdStr = String(userId);

  if (
    moduleDoc.assignedDeveloper &&
    String(moduleDoc.assignedDeveloper) === userIdStr
  ) {
    return true;
  }
  if (
    Array.isArray(moduleDoc.assignedDevelopers) &&
    moduleDoc.assignedDevelopers.some((d) => String(d) === userIdStr)
  ) {
    return true;
  }

  if (moduleDoc.project) {
    return isUserAssignedToProject(userId, moduleDoc.project);
  }
  return false;
}

module.exports = {
  normalizeDeveloperIds,
  getUserTeams,
  getUserAssignedProjectIds,
  getUserAssignedModuleIds,
  isUserAssignedToProject,
  isUserAssignedToModule
};
