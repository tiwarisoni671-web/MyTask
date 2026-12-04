import { useEffect, useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  deleteTaskApi,
  fetchEmployeesApi,
  fetchTasksApi,
  updateTaskApi,
} from '../services/api'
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
  const session = getSession()
  const isEmployee = session?.role === 'employee'
  const empId = session?.empId || ''

  const [tasks, setTasks] = useState([])
  const [employees, setEmployees] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [busyTaskId, setBusyTaskId] = useState('')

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
    <div className="space-y-4">
      <div>
        <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          {isEmployee ? 'My Tasks' : 'Task Management'}
        </h1>
        <p className="text-[11px] text-slate-400">
          {isEmployee
            ? 'View your assigned tasks and update progress status'
            : 'Add, edit, and manage tasks assigned to employees'}
        </p>
      </div>

      <div className="rounded-2xl border border-[#10255d] bg-white p-4 shadow-2xs dark:border-blue-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {isEmployee ? 'Assigned Tasks' : 'All Tasks'} ({tasks.length})
            </h2>
            <p className="text-[11px] text-slate-400">
              Fields: Task ID, Emp ID, Task Name, Task Desc, Due Date, Status
            </p>
          </div>
          {!isEmployee && (
            <Link
              to="/tasks/add"
              className="rounded-xl bg-[#5b4ef5] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#4b3ee0]"
            >
              + Add Task
            </Link>
          )}
        </div>

        {/* Status Filter Pills */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {FILTER_OPTIONS.map((option) => {
            const isActive = statusFilter === option.value
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatusFilter(option.value)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  isActive
                    ? 'bg-[#10255d] text-white shadow-xs dark:bg-blue-600'
                    : 'border border-[#10255d]/25 bg-[#f8f9fc] text-slate-600 hover:bg-slate-100 dark:border-blue-800/70 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {option.label} ({statusCounts[option.value] ?? 0})
              </button>
            )
          })}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
          >
            {errorMessage}
          </div>
        )}

        {loading ? (
          <p className="py-10 text-center text-xs text-slate-400">
            Loading tasks...
          </p>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="mt-4 space-y-2.5 md:hidden">
              {filteredTasks.map((task) => {
                const assignedEmp = employeeMap.get(task.empId)
                return (
                  <div
                    key={task.taskId}
                    className="rounded-xl border border-[#10255d]/60 bg-slate-50/70 p-3 dark:border-blue-800 dark:bg-slate-800/50"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          Task Name
                        </p>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          {task.taskName}
                        </p>
                      </div>
                      <StatusBadge status={task.status} />
                    </div>

                    <div className="mt-2.5 space-y-1.5 rounded-lg border border-[#10255d]/15 bg-white/80 p-2.5 text-[11px] dark:border-blue-800/60 dark:bg-slate-900/60">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-medium text-slate-400">
                          Task ID
                        </span>
                        <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                          {task.taskId}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-medium text-slate-400">
                          Emp ID
                        </span>
                        <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                          {task.empId}
                          {assignedEmp ? ` (${assignedEmp.name})` : ''}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-medium text-slate-400">
                          Due Date
                        </span>
                        <span className="font-mono text-slate-600 dark:text-slate-300">
                          {task.dueDate}
                        </span>
                      </div>
                      <div className="border-t border-slate-100 pt-1.5 dark:border-slate-800">
                        <span className="block text-[10px] font-medium text-slate-400">
                          Task Desc
                        </span>
                        <p className="mt-0.5 leading-relaxed text-slate-600 dark:text-slate-300">
                          {task.taskDesc}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      {isEmployee ? (
                        <select
                          aria-label={`Update status for ${task.taskName}`}
                          disabled={busyTaskId === task.taskId}
                          value={task.status}
                          onChange={(e) =>
                            handleStatusChange(task.taskId, e.target.value)
                          }
                          className="w-full rounded-lg border border-[#10255d]/60 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 focus:border-[#0a1638] focus:outline-none disabled:opacity-60 dark:border-blue-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                        >
                          {TASK_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <>
                          <Link
                            to={`/tasks/edit/${encodeURIComponent(task.taskId)}`}
                            className="flex-1 rounded-lg border border-[#10255d]/60 bg-white py-1.5 text-center text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-blue-700 dark:bg-slate-900 dark:text-slate-300"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            disabled={busyTaskId === task.taskId}
                            onClick={() => handleDelete(task.taskId)}
                            className="flex-1 rounded-lg border border-rose-200 bg-rose-50 py-1.5 text-[11px] font-medium text-rose-600 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-400 cursor-pointer"
                          >
                            {busyTaskId === task.taskId ? 'Deleting...' : 'Delete'}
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

            {/* Tablet & Desktop Table View */}
            <div className="mt-4 hidden md:block overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead>
                  <tr className="border-y border-[#10255d]/25 bg-[#f8f9fc] text-[11px] font-semibold text-slate-500 dark:border-blue-800/70 dark:bg-slate-800/70 dark:text-slate-400">
                    <th className="px-3 py-2.5 whitespace-nowrap">Task ID</th>
                    <th className="px-3 py-2.5 whitespace-nowrap">Emp ID</th>
                    <th className="px-3 py-2.5 whitespace-nowrap">Task Name</th>
                    <th className="w-[220px] lg:w-[250px] px-3 py-2.5 whitespace-nowrap">
                      Task Desc
                    </th>
                    <th className="px-3 py-2.5 whitespace-nowrap">Due Date</th>
                    <th className="px-3 py-2.5 whitespace-nowrap">Status</th>
                    <th className="px-3 py-2.5 text-right whitespace-nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#10255d]/15 dark:divide-blue-800/50">
                  {filteredTasks.map((task) => {
                    const assignedEmp = employeeMap.get(task.empId)
                    return (
                      <tr
                        key={task.taskId}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                      >
                        <td className="px-3 py-2.5 font-mono text-[11px] font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {task.taskId}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span className="font-mono text-[11px] font-medium text-slate-700 dark:text-slate-300">
                            {task.empId}
                          </span>
                          {assignedEmp && (
                            <p className="text-[10px] text-slate-400">
                              {assignedEmp.name}
                            </p>
                          )}
                        </td>
                        <td className="max-w-[180px] px-3 py-2.5 font-medium text-slate-900 dark:text-white">
                          <p title={task.taskName} className="truncate">
                            {task.taskName}
                          </p>
                        </td>
                        <td className="w-[220px] max-w-[220px] lg:w-[250px] lg:max-w-[250px] px-3 py-2.5 text-slate-500 dark:text-slate-400">
                          <p title={task.taskDesc} className="truncate">
                            {task.taskDesc}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {task.dueDate}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <StatusBadge status={task.status} />
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          {isEmployee ? (
                            <select
                              aria-label={`Update status for ${task.taskName}`}
                              disabled={busyTaskId === task.taskId}
                              value={task.status}
                              onChange={(e) =>
                                handleStatusChange(task.taskId, e.target.value)
                              }
                              className="rounded-lg border border-[#10255d]/60 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 focus:border-[#0a1638] focus:outline-none disabled:opacity-60 dark:border-blue-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                            >
                              {TASK_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <Link
                                to={`/tasks/edit/${encodeURIComponent(task.taskId)}`}
                                className="rounded-lg border border-[#10255d]/60 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-blue-700 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                Edit
                              </Link>
                              <button
                                type="button"
                                disabled={busyTaskId === task.taskId}
                                onClick={() => handleDelete(task.taskId)}
                                className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-400 dark:hover:bg-rose-900/60 cursor-pointer"
                              >
                                {busyTaskId === task.taskId
                                  ? 'Deleting...'
                                  : 'Delete'}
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
                        className="px-3 py-8 text-center text-xs text-slate-400"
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
    </div>
  )
}

export default TaskManagement
