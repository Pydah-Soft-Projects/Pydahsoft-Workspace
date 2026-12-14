import { useState, useEffect } from 'react';
import { fetchApi } from '../../config/api';
import LoadingSpinner from '../../components/Loader/LoadingSpinner';
import Icon from '../../components/Icon';

const KEY_BADGE_COLORS = [
  'bg-sky-50 text-sky-700 border-sky-200',
  'bg-blue-50 text-blue-700 border-blue-200',
  'bg-purple-50 text-purple-700 border-purple-200',
  'bg-amber-50 text-amber-800 border-amber-200',
  'bg-indigo-50 text-indigo-700 border-indigo-200',
  'bg-rose-50 text-rose-700 border-rose-200',
  'bg-teal-50 text-teal-700 border-teal-200',
  'bg-cyan-50 text-cyan-700 border-cyan-200',
];

const getKeyBadgeColor = (keyStr, index = 0) => {
  if (!keyStr) return KEY_BADGE_COLORS[index % KEY_BADGE_COLORS.length];
  let hash = 0;
  for (let i = 0; i < keyStr.length; i++) {
    hash = keyStr.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colorIndex = Math.abs(hash) % KEY_BADGE_COLORS.length;
  return KEY_BADGE_COLORS[colorIndex];
};

export default function TaskManagement({ currentUser }) {
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [, setProjects] = useState([]);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);

  // Re-assign Task Modal State
  const [reassigningTask, setReassigningTask] = useState(null);
  const [selectedAssigneeId, setSelectedAssigneeId] = useState('');

  const isManager = currentUser?.role === 'superadmin' || currentUser?.role === 'superior';
  const isSuperAdmin = currentUser?.role === 'superadmin';

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    project: '',
    module: '',
    assignedTo: '',
    priority: 'Medium',
    estimatedHours: 8,
    dueDate: ''
  });

  const loadData = async () => {
    if (!tasks || tasks.length === 0) setLoading(true);
    setError('');
    try {
      const [taskRes, empRes, projRes, modRes] = await Promise.all([
        fetchApi('/tasks'),
        fetchApi('/employees'),
        fetchApi('/projects'),
        fetchApi('/modules')
      ]);
      setTasks(taskRes.data);
      setEmployees(empRes.data);
      setProjects(projRes.data);
      setModules(modRes.data);
    } catch (err) {
      if (!tasks || tasks.length === 0) setError(err.message || 'Failed to load task data');
    } finally {
      setLoading(false);
    }
  };

  const handleModuleSelect = (modId) => {
    const selectedMod = modules.find((m) => m._id === modId);
    const parentProjId = selectedMod ? (typeof selectedMod.project === 'object' ? selectedMod.project?._id : selectedMod.project) : '';
    setFormData((prev) => ({
      ...prev,
      module: modId,
      project: parentProjId || prev.project
    }));
  };

  useEffect(() => {
    loadData();

    const handleOpenModal = () => {
      if (modules.length > 0 && !formData.module) {
        handleModuleSelect(modules[0]._id);
      }
      setShowModal(true);
    };
    window.addEventListener('open-create-task-modal', handleOpenModal);
    return () => window.removeEventListener('open-create-task-modal', handleOpenModal);
  }, [modules, formData.module]);

  const handleDeleteTask = async (taskId, title) => {
    if (!window.confirm(`Are you sure you want to delete task '${title}'? This cannot be undone.`)) return;
    try {
      await fetchApi(`/tasks/${taskId}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      alert(`Failed to delete task: ${err.message}`);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!formData.module) {
      alert('Please select a parent module');
      return;
    }
    try {
      await fetchApi('/tasks', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      setShowModal(false);
      setFormData({
        title: '',
        description: '',
        project: '',
        module: '',
        assignedTo: '',
        priority: 'Medium',
        estimatedHours: 8,
        dueDate: ''
      });
      loadData();
    } catch (err) {
      alert(`Failed to create task: ${err.message}`);
    }
  };

  const handleReassignSubmit = async (e) => {
    e.preventDefault();
    if (!reassigningTask || !selectedAssigneeId) return;
    try {
      await fetchApi(`/tasks/${reassigningTask._id}`, {
        method: 'PUT',
        body: JSON.stringify({ assignedTo: selectedAssigneeId })
      });
      setReassigningTask(null);
      setSelectedAssigneeId('');
      loadData();
    } catch (err) {
      alert(`Failed to re-assign task: ${err.message}`);
    }
  };

  const updateStatus = async (taskId, newStatus) => {
    try {
      await fetchApi(`/tasks/${taskId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus })
      });
      loadData();
    } catch (err) {
      alert(`Status transition error: ${err.message}`);
    }
  };

  const canCreateTasks = isManager || currentUser?.permissions?.canCreateTasks !== false;
  const currentUserId = (currentUser?._id || currentUser?.id)?.toString();

  const displayedTasks = isManager
    ? tasks
    : tasks.filter((task) => {
        const assigneeId = (typeof task.assignedTo === 'object' ? task.assignedTo?._id : task.assignedTo)?.toString();
        const creatorId = (typeof task.createdBy === 'object' ? task.createdBy?._id : task.createdBy)?.toString();
        return (assigneeId && assigneeId === currentUserId) || (creatorId && creatorId === currentUserId);
      });

  return (
    <div className="space-y-4">
      {canCreateTasks && (
        <div className="hidden md:flex justify-end">
          <button
            onClick={() => {
              if (modules.length > 0 && !formData.module) {
                handleModuleSelect(modules[0]._id);
              }
              setShowModal(true);
            }}
            className="px-4 py-2 bg-[#00c5b5] text-white rounded-xl text-xs font-bold shadow-sm hover:bg-[#009e91]"
          >
            + Create & Assign Task
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 text-red-600 rounded-xl text-xs font-semibold">{error}</div>
      )}

      {loading ? (
        <LoadingSpinner message="Loading tasks..." />
      ) : displayedTasks.length === 0 ? (
        <div className="p-8 bg-white rounded-2xl border border-gray-100 shadow-sm text-center text-xs font-medium text-gray-500">
          No assigned tasks found for your employee profile.
        </div>
      ) : (
        <>
          {/* MOBILE CARDS VIEW (< md) */}
          <div className="grid grid-cols-1 gap-2.5 md:hidden">
            {displayedTasks.map((task, idx) => {
              const taskBadgeStyle = getKeyBadgeColor(task.taskId, idx);
              return (
                <div key={task._id} className="bg-white rounded-xl border border-gray-100 p-2.5 shadow-sm space-y-2">
                  {/* Header: Task ID + Priority + Status */}
                  <div className="flex items-center justify-between border-b border-gray-100 pb-1.5 gap-1.5">
                    <div className="flex items-center gap-1">
                      <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded-md border ${taskBadgeStyle}`}>
                        {task.taskId || 'TSK'}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase ${
                        task.priority === 'Critical' ? 'bg-red-100 text-red-700' :
                        task.priority === 'High' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {task.priority}
                      </span>
                    </div>

                    <span className={`px-1.5 py-0.5 rounded-full text-[8px] font-extrabold uppercase shrink-0 ${
                      task.status === 'Approved' ? 'bg-teal-100 text-teal-800' :
                      task.status === 'Submitted for Review' ? 'bg-amber-100 text-amber-800' :
                      task.status === 'In Progress' ? 'bg-blue-100 text-blue-800' :
                      task.status === 'Rejected' ? 'bg-rose-100 text-rose-800' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {task.status}
                    </span>
                  </div>

                  {/* Task Title & Parent Module */}
                  <div className="space-y-0.5">
                    <h4 className="text-[11px] font-black text-[#071c46]">{task.title}</h4>
                    <p className="text-[9.5px] text-gray-500 font-medium">
                      Module: <strong className="text-gray-700">{task.module?.name || 'General'}</strong>
                      {task.project?.name && <span className="text-gray-400"> • {task.project.name}</span>}
                    </p>
                  </div>

                  {/* Employee & Team Details Card Box */}
                  <div className="p-2 bg-gray-50/80 rounded-lg border border-gray-100 text-[10px] space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500 font-medium">Assigned Person:</span>
                      <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-extrabold border ${getKeyBadgeColor(task.assignedTo?.name || 'Unassigned', 1)}`}>
                        {task.assignedTo?.name || 'Unassigned'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[9.5px]">
                      <span className="text-gray-400 font-medium">Team:</span>
                      <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-extrabold border ${getKeyBadgeColor(task.team?.name || 'Team', 2)}`}>
                        {task.team?.name || 'Team Assigned'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[9.5px] pt-1 border-t border-gray-100">
                      <span className="text-gray-400 font-medium">Logged Hours:</span>
                      <span className="font-bold text-gray-700">{task.estimatedHours || 0}h Est / <strong className="text-[#00c5b5]">{task.actualHours || 0}h Act</strong></span>
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="pt-1.5 border-t border-gray-100 flex items-center justify-end gap-1">
                    {canCreateTasks && (
                      <button
                        onClick={() => {
                          setReassigningTask(task);
                          setSelectedAssigneeId(task.assignedTo?._id || '');
                        }}
                        className="py-1 px-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[9px] font-bold border border-indigo-200 flex items-center justify-center gap-0.5 cursor-pointer transition-all active:scale-95"
                      >
                        <Icon name="activity" className="w-2.5 h-2.5 text-indigo-600" /> Re-assign Task
                      </button>
                    )}

                    {isSuperAdmin && (
                      <button
                        onClick={() => handleDeleteTask(task._id, task.title)}
                        aria-label="Delete task"
                        className="py-1 px-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-[9px] font-bold border border-red-200 flex items-center justify-center active:scale-95"
                      >
                        <Icon name="trash" className="w-2.5 h-2.5" />
                      </button>
                    )}

                    {!isManager && (
                      <>
                        {task.status === 'Not Started' && (
                          <button
                            onClick={() => updateStatus(task._id, 'In Progress')}
                            className="py-1 px-2.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-[9px] font-bold border border-blue-200 active:scale-95"
                          >
                            Start Task
                          </button>
                        )}
                        {task.status === 'In Progress' && (
                          <>
                            <button
                              onClick={() => updateStatus(task._id, 'Paused')}
                              className="py-1 px-2 bg-amber-50 text-amber-600 hover:bg-amber-100 rounded-lg text-[9px] font-bold border border-amber-200 active:scale-95"
                            >
                              Pause
                            </button>
                            <button
                              onClick={() => updateStatus(task._id, 'Submitted for Review')}
                              className="py-1 px-2 bg-teal-50 text-teal-600 hover:bg-teal-100 rounded-lg text-[9px] font-bold border border-teal-200 active:scale-95"
                            >
                              Submit
                            </button>
                          </>
                        )}
                        {task.status === 'Paused' && (
                          <button
                            onClick={() => updateStatus(task._id, 'In Progress')}
                            className="py-1 px-2.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-[9px] font-bold border border-blue-200 active:scale-95"
                          >
                            Resume
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* DESKTOP TABLE VIEW (>= md) */}
          <div className="hidden md:block bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                    <th className="p-4">Task ID & Title</th>
                    <th className="p-4">Parent Module / Project</th>
                    <th className="p-4">Team & Assigned Person</th>
                    <th className="p-4">Priority</th>
                    <th className="p-4">Est / Act Hours</th>
                    <th className="p-4">Lifecycle Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {displayedTasks.map((task, idx) => {
                    const taskBadgeStyle = getKeyBadgeColor(task.taskId, idx);
                    return (
                      <tr key={task._id} className="hover:bg-gray-50/60">
                        <td className="p-4">
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-lg border mr-1 ${taskBadgeStyle}`}>
                            {task.taskId || 'TSK'}
                          </span>
                          <strong className="text-[#071c46] font-bold">{task.title}</strong>
                        </td>
                        <td className="p-4 font-medium text-gray-700">
                          <strong className="text-[#071c46] block">{task.module?.name || 'General Module'}</strong>
                          <small className="text-[10px] text-gray-400">Project: {task.project?.name || 'N/A'}</small>
                        </td>
                        <td className="p-4 space-y-1">
                          <span className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold border block w-fit ${getKeyBadgeColor(task.assignedTo?.name || 'Unassigned', 1)}`}>
                            {task.assignedTo?.name || 'Unassigned'}
                          </span>
                          <span className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold border block w-fit ${getKeyBadgeColor(task.team?.name || 'Team', 2)}`}>
                            {task.team?.name || 'Team Assigned'}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            task.priority === 'Critical' ? 'bg-red-100 text-red-700' :
                            task.priority === 'High' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-700'
                          }`}>
                            {task.priority}
                          </span>
                        </td>
                        <td className="p-4 font-semibold text-gray-700">
                          {task.estimatedHours || 0}h / <span className="text-[#00c5b5]">{task.actualHours || 0}h</span>
                        </td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                            task.status === 'Approved' ? 'bg-teal-100 text-teal-800' :
                            task.status === 'Submitted for Review' ? 'bg-amber-100 text-amber-800' :
                            task.status === 'In Progress' ? 'bg-blue-100 text-blue-800' :
                            task.status === 'Rejected' ? 'bg-rose-100 text-rose-800' : 'bg-gray-100 text-gray-700'
                          }`}>
                            {task.status}
                          </span>
                        </td>

                        <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                          {canCreateTasks && (
                            <button
                              onClick={() => {
                                setReassigningTask(task);
                                setSelectedAssigneeId(task.assignedTo?._id || '');
                              }}
                              className="px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-[11px] font-bold border border-indigo-200"
                            >
                              <span className="inline-flex items-center gap-1"><Icon name="activity" className="w-3.5 h-3.5" /> Re-assign</span>
                            </button>
                          )}

                          {isSuperAdmin && (
                            <button
                              onClick={() => handleDeleteTask(task._id, task.title)}
                              aria-label="Delete task"
                              className="px-2 py-1 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-[11px] font-bold border border-red-200"
                            >
                              <Icon name="trash" className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {!isManager && (
                            <>
                              {task.status === 'Not Started' && (
                                <button
                                  onClick={() => updateStatus(task._id, 'In Progress')}
                                  className="px-2 py-1 bg-blue-50 text-blue-600 rounded text-[11px] font-bold hover:bg-blue-100"
                                >
                                  Start
                                </button>
                              )}
                              {task.status === 'In Progress' && (
                                <>
                                  <button
                                    onClick={() => updateStatus(task._id, 'Paused')}
                                    className="px-2 py-1 bg-amber-50 text-amber-600 rounded text-[11px] font-bold hover:bg-amber-100"
                                  >
                                    Pause
                                  </button>
                                  <button
                                    onClick={() => updateStatus(task._id, 'Submitted for Review')}
                                    className="px-2 py-1 bg-teal-50 text-teal-600 rounded text-[11px] font-bold hover:bg-teal-100"
                                  >
                                    Submit
                                  </button>
                                </>
                              )}
                              {task.status === 'Paused' && (
                                <button
                                  onClick={() => updateStatus(task._id, 'In Progress')}
                                  className="px-2 py-1 bg-blue-50 text-blue-600 rounded text-[11px] font-bold hover:bg-blue-100"
                                >
                                  Resume
                                </button>
                              )}
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Re-assign Task Modal */}
      {reassigningTask && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100 space-y-4">
            <h3 className="text-base font-bold text-[#071c46]">Assign / Re-assign Task</h3>
            <p className="text-xs text-gray-500">Re-assign task <strong className="text-gray-800">{reassigningTask.title}</strong> to the next level team member</p>

            <form onSubmit={handleReassignSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">Select Assignee (Next Level)</label>
                <select
                  required
                  value={selectedAssigneeId}
                  onChange={(e) => setSelectedAssigneeId(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-xs font-medium focus:border-[#00c5b5] focus:outline-none bg-white"
                >
                  <option value="">Select Assignee</option>
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.name} ({emp.designation || emp.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setReassigningTask(null)}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-xs font-bold text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#00c5b5] text-white rounded-xl text-xs font-bold hover:bg-[#009e91]"
                >
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Task Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100">
            <h3 className="text-base font-bold text-[#071c46] mb-4">Create Sub-module / Task</h3>
            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">Select Parent Module</label>
                <select
                  required
                  value={formData.module}
                  onChange={(e) => handleModuleSelect(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-xs font-medium focus:border-[#00c5b5] focus:outline-none bg-white"
                >
                  <option value="">Select Parent Module</option>
                  {modules.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name} ({m.assignedTeam?.name ? `Team: ${m.assignedTeam.name}` : 'Unassigned Team'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">Sub-module / Task Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. JWT Token Validation Logic"
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-xs font-medium focus:border-[#00c5b5] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">Assign to (Next Level)</label>
                <select
                  required
                  value={formData.assignedTo}
                  onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-xs font-medium focus:border-[#00c5b5] focus:outline-none bg-white"
                >
                  <option value="">Select Assignee</option>
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.name} ({emp.designation || emp.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">Estimated Hours</label>
                  <input
                    type="number"
                    value={formData.estimatedHours}
                    onChange={(e) => setFormData({ ...formData, estimatedHours: Number(e.target.value) })}
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-xs font-medium focus:border-[#00c5b5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl p-2.5 text-xs font-medium focus:border-[#00c5b5] focus:outline-none bg-white"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-xs font-bold text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#00c5b5] text-white rounded-xl text-xs font-bold hover:bg-[#009e91]"
                >
                  Create & Assign Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
