import { useEffect, useMemo, useState } from 'react'
import { FiEdit2, FiEye, FiPlus, FiTrash2 } from 'react-icons/fi'
import {
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
} from 'react-router-dom'
import AddTaskModal from '../component/AddTaskModal'
import ViewTaskModal from '../component/ViewTaskModal'
import {
  deleteTaskApi,
  fetchEmployeesApi,
  fetchTasksApi,
  updateTaskApi,
} from '../services/api'
import { showConfirmAlert } from '../utils/confirmAlert'
import {
  getSession,
  getStatusBadgeMeta,
  TASK_STATUS_OPTIONS,
} from '../utils/workspaceStore'

const FILTER_OPTIONS = [{ value: 'all', label: 'All' }, ...TASK_STATUS_OPTIONS]

function StatusBadge({ status }) {
  const meta = getStatusBadgeMeta(status)
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${meta.pillClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  )
}

function TaskManagement() {
  const { searchQuery = '', refreshWorkspace } = useOutletContext() ?? {}
  const { taskId: routeTaskId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const session = getSession()
  const isEmployee = session?.role === 'employee'
  const empId = session?.empId || ''

  const [tasks, setTasks] = useState([])
  const [employees, setEmployees] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [busyTaskId, setBusyTaskId] = useState('')
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [viewingTask, setViewingTask] = useState(null)

  const decodedRouteTaskId = routeTaskId ? decodeURIComponent(routeTaskId) : ''
  const isAddRoute = location.pathname === '/tasks/add'
  const isBareEditRoute = location.pathname === '/tasks/edit'
  const routeEditingTask =
    !loading && !isEmployee
      ? decodedRouteTaskId
        ? tasks.find(
            (task) =>
              task.taskId.toLowerCase() === decodedRouteTaskId.toLowerCase(),
          ) || null
        : isBareEditRoute
          ? tasks[0] || null
          : null
      : null
  const activeTaskToEdit = editingTask || routeEditingTask
  const isModalOpen =
    !isEmployee && (addModalOpen || isAddRoute || Boolean(activeTaskToEdit))
  const routeNotFoundMessage =
    !loading && !isEmployee && decodedRouteTaskId && !routeEditingTask
      ? `Task "${decodedRouteTaskId}" not found.`
      : ''

  const handleCloseFormModal = () => {
    setAddModalOpen(false)
    setEditingTask(null)
    if (isAddRoute || isBareEditRoute || decodedRouteTaskId) {
      navigate('/tasks', { replace: true })
    }
  }

  useEffect(() => {
    let isMounted = true

    async function loadData() {
      setLoading(true)
      setErrorMessage('')
      try {
        const [tasksRes, employeesRes] = await Promise.all([
          fetchTasksApi(isEmployee ? { empId } : {}),
          fetchEmployeesApi(),
        ])
        if (!isMounted) return
        setTasks(tasksRes.data || [])
        setEmployees(employeesRes.data || [])
      } catch (error) {
        if (isMounted) {
          setErrorMessage(error?.message || 'Failed to load tasks.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadData()
    return () => {
      isMounted = false
    }
  }, [isEmployee, empId])

  const employeeMap = useMemo(
    () => new Map(employees.map((emp) => [emp.empId, emp])),
    [employees],
  )

  const statusCounts = useMemo(() => {
    const counts = {
      all: tasks.length,
      pending: 0,
      'in-progress': 0,
      completed: 0,
    }
    for (const task of tasks) {
      if (counts[task.status] !== undefined) {
        counts[task.status] += 1
      }
    }
    return counts
  }, [tasks])

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return tasks.filter((task) => {
      if (statusFilter !== 'all' && task.status !== statusFilter) {
        return false
      }
      if (!query) return true

      const empName = employeeMap.get(task.empId)?.name?.toLowerCase() || ''
      const statusLabel = getStatusBadgeMeta(task.status).label.toLowerCase()

      return (
        task.taskId.toLowerCase().includes(query) ||
        task.empId.toLowerCase().includes(query) ||
        empName.includes(query) ||
        task.taskName.toLowerCase().includes(query) ||
        task.taskDesc.toLowerCase().includes(query) ||
        task.dueDate.toLowerCase().includes(query) ||
        task.status.toLowerCase().includes(query) ||
        statusLabel.includes(query)
      )
    })
  }, [tasks, statusFilter, searchQuery, employeeMap])

  const handleDelete = async (taskId) => {
    const targetTask = tasks.find((task) => task.taskId === taskId)
    const taskLabel = targetTask?.taskName
      ? `"${targetTask.taskName}" (${taskId})`
      : taskId

    const confirmed = await showConfirmAlert({
      title: 'Delete Task?',
      text: `Are you sure you want to delete ${taskLabel}? This action cannot be undone.`,
      confirmText: 'Yes, Delete',
      cancelText: 'Cancel',
      icon: 'warning',
      variant: 'danger',
    })
    if (!confirmed) return

    setBusyTaskId(taskId)
    setErrorMessage('')
    try {
      await deleteTaskApi(taskId)
      setTasks((prev) => prev.filter((task) => task.taskId !== taskId))
      refreshWorkspace?.()
    } catch (error) {
      setErrorMessage(error?.message || 'Failed to delete task.')
    } finally {
      setBusyTaskId('')
    }
  }

  const handleStatusChange = async (taskId, nextStatus) => {
    setBusyTaskId(taskId)
    setErrorMessage('')
    try {
      const response = await updateTaskApi(taskId, { status: nextStatus })
      setTasks((prev) =>
        prev.map((task) => (task.taskId === taskId ? response.data : task)),
      )
      refreshWorkspace?.()
    } catch (error) {
      setErrorMessage(error?.message || 'Failed to update task status.')
    } finally {
      setBusyTaskId('')
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
          {isEmployee ? 'My Tasks' : 'Task Management'}
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          {isEmployee
            ? 'View your assigned tasks and update progress status'
            : 'Add, edit, and manage tasks assigned to employees'}
        </p>
      </div>

      <div className="rounded-2xl bg-white p-5 sm:p-6 shadow-[0_1px_6px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {FILTER_OPTIONS.map((option) => {
              const isActive = statusFilter === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStatusFilter(option.value)}
                  className={`rounded-full px-3.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    isActive
                      ? 'bg-[#5b4ef5] text-white shadow-xs'
                      : 'bg-[#f7f9ff] text-slate-600 hover:bg-[#eef2ff]'
                  }`}
                >
                  {option.label} ({statusCounts[option.value] ?? 0})
                </button>
              )
            })}
          </div>

          {!isEmployee && (
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#5b4ef5] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#4b3ee0] cursor-pointer"
            >
              <FiPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Task</span>
            </button>
          )}
        </div>

        {(errorMessage || routeNotFoundMessage) && (
          <div
            role="alert"
            className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            {errorMessage || routeNotFoundMessage}
          </div>
        )}

        {loading ? (
          <p className="py-10 text-center text-xs text-slate-400">
            Loading tasks...
          </p>
        ) : (
          <>
            {/* Mobile Card View (Borderless with Side Shadow) */}
            <div className="mt-4 space-y-3 md:hidden">
              {filteredTasks.map((task) => {
                const assignedEmp = employeeMap.get(task.empId)
                return (
                  <div
                    key={task.taskId}
                    className="rounded-xl bg-[#f8faff] p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          Task Name
                        </p>
                        <p className="text-xs font-semibold text-slate-900">
                          {task.taskName}
                        </p>
                      </div>
                      <StatusBadge status={task.status} />
                    </div>

                    <div className="mt-2.5 space-y-1.5 rounded-lg bg-white p-2.5 text-[11px] shadow-2xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-medium text-slate-400">
                          Task ID
                        </span>
                        <span className="font-mono font-semibold text-[#001f5b]">
                          {task.taskId}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-medium text-slate-400">
                          Emp ID
                        </span>
                        <span className="font-mono font-semibold text-slate-700">
                          {task.empId}
                          {assignedEmp ? ` (${assignedEmp.name})` : ''}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-medium text-slate-400">
                          Due Date
                        </span>
                        <span className="font-mono text-slate-600">
                          {task.dueDate}
                        </span>
                      </div>
                      <div className="border-t border-slate-100 pt-1.5">
                        <span className="block text-[10px] font-medium text-slate-400">
                          Task Desc
                        </span>
                        <p className="mt-0.5 leading-relaxed text-slate-600">
                          {task.taskDesc}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-end gap-2">
                      {isEmployee ? (
                        <>
                          <select
                            aria-label={`Update status for ${task.taskName}`}
                            disabled={busyTaskId === task.taskId}
                            value={task.status}
                            onChange={(e) =>
                              handleStatusChange(task.taskId, e.target.value)
                            }
                            className="flex-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#5b4ef5]/30 disabled:opacity-60 cursor-pointer"
                          >
                            {TASK_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => setViewingTask(task)}
                            aria-label={`View ${task.taskName}`}
                            title="View"
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition hover:bg-blue-600 hover:text-white cursor-pointer"
                          >
                            <FiEye className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setViewingTask(task)}
                            aria-label={`View ${task.taskName}`}
                            title="View"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition hover:bg-blue-600 hover:text-white cursor-pointer"
                          >
                            <FiEye className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTask(task)}
                            aria-label={`Edit ${task.taskName}`}
                            title="Edit"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-2xs transition hover:bg-slate-100 cursor-pointer"
                          >
                            <FiEdit2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={busyTaskId === task.taskId}
                            onClick={() => handleDelete(task.taskId)}
                            aria-label={`Delete ${task.taskName}`}
                            title="Delete"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 transition hover:bg-rose-600 hover:text-white disabled:opacity-60 cursor-pointer"
                          >
                            <FiTrash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}

              {filteredTasks.length === 0 && (
                <p className="py-8 text-center text-xs text-slate-400">
                  No tasks found.
                </p>
              )}
            </div>

            {/* Tablet & Desktop Adjusted Borderless Table */}
            <div className="mt-5 hidden md:block overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="bg-[#f7f9ff] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="rounded-l-xl px-3.5 py-3 whitespace-nowrap">
                      Task ID
                    </th>
                    <th className="px-3.5 py-3 whitespace-nowrap">Emp ID</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">Task Name</th>
                    <th className="w-[200px] lg:w-[240px] px-3.5 py-3 whitespace-nowrap">
                      Task Desc
                    </th>
                    <th className="px-3.5 py-3 whitespace-nowrap">Due Date</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">Status</th>
                    <th className="rounded-r-xl px-3.5 py-3 text-right whitespace-nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTasks.map((task) => {
                    const assignedEmp = employeeMap.get(task.empId)
                    return (
                      <tr
                        key={task.taskId}
                        className="transition hover:bg-[#f8faff]"
                      >
                        <td className="px-3.5 py-3 font-mono text-[11px] font-semibold text-[#001f5b] whitespace-nowrap">
                          {task.taskId}
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <span className="font-mono text-[11px] font-semibold text-slate-700">
                            {task.empId}
                          </span>
                          {assignedEmp && (
                            <p className="text-[10px] text-slate-400">
                              {assignedEmp.name}
                            </p>
                          )}
                        </td>
                        <td className="max-w-[160px] px-3.5 py-3 font-medium text-slate-900">
                          <p title={task.taskName} className="truncate">
                            {task.taskName}
                          </p>
                        </td>
                        <td className="w-[200px] max-w-[200px] lg:w-[240px] lg:max-w-[240px] px-3.5 py-3 text-slate-500">
                          <p title={task.taskDesc} className="truncate">
                            {task.taskDesc}
                          </p>
                        </td>
                        <td className="px-3.5 py-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          {task.dueDate}
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <StatusBadge status={task.status} />
                        </td>
                        <td className="px-3.5 py-3 text-right whitespace-nowrap">
                          {isEmployee ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setViewingTask(task)}
                                aria-label={`View ${task.taskName}`}
                                title="View"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition hover:bg-blue-600 hover:text-white cursor-pointer"
                              >
                                <FiEye className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <select
                                aria-label={`Update status for ${task.taskName}`}
                                disabled={busyTaskId === task.taskId}
                                value={task.status}
                                onChange={(e) =>
                                  handleStatusChange(task.taskId, e.target.value)
                                }
                                className="rounded-lg bg-[#f7f9ff] px-2.5 py-1.5 text-[11px] font-medium text-slate-700 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#5b4ef5]/30 disabled:opacity-60 cursor-pointer"
                              >
                                {TASK_STATUS_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setViewingTask(task)}
                                aria-label={`View ${task.taskName}`}
                                title="View"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition hover:bg-blue-600 hover:text-white cursor-pointer"
                              >
                                <FiEye className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingTask(task)}
                                aria-label={`Edit ${task.taskName}`}
                                title="Edit"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition hover:bg-slate-200 cursor-pointer"
                              >
                                <FiEdit2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={busyTaskId === task.taskId}
                                onClick={() => handleDelete(task.taskId)}
                                aria-label={`Delete ${task.taskName}`}
                                title="Delete"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 transition hover:bg-rose-600 hover:text-white disabled:opacity-60 cursor-pointer"
                              >
                                <FiTrash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}

                  {filteredTasks.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-3.5 py-8 text-center text-xs text-slate-400"
                      >
                        No tasks found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <AddTaskModal
        isOpen={isModalOpen}
        existingTasks={tasks}
        employees={employees}
        taskToEdit={activeTaskToEdit}
        onClose={handleCloseFormModal}
        onCreated={(createdTask) => {
          if (createdTask) {
            setTasks((prev) => [createdTask, ...prev])
          }
          refreshWorkspace?.()
        }}
        onUpdated={(updatedTask) => {
          if (updatedTask) {
            setTasks((prev) =>
              prev.map((task) =>
                task.id === updatedTask.id ? updatedTask : task,
              ),
            )
          }
          refreshWorkspace?.()
        }}
      />

      <ViewTaskModal
        task={viewingTask}
        employee={viewingTask ? employeeMap.get(viewingTask.empId) : null}
        isEmployee={isEmployee}
        onClose={() => setViewingTask(null)}
        onEdit={(t) => setEditingTask(t)}
      />
    </div>
  )
}

export default TaskManagement
