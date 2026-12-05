import { useEffect, useMemo, useState } from 'react'
import {
  FiArrowLeft,
  FiBriefcase,
  FiCalendar,
  FiCheckCircle,
  FiCheckSquare,
  FiClock,
  FiEdit2,
  FiMail,
  FiMapPin,
  FiRefreshCw,
} from 'react-icons/fi'
import { Link, useParams } from 'react-router-dom'
import { fetchEmployeeByIdApi, fetchTasksApi } from '../services/api'
import { getStatusBadgeMeta } from '../utils/workspaceStore'

const CARD_SHADOW_CLASS =
  'rounded-2xl bg-white shadow-[0_1px_6px_rgba(15,23,42,0.04)]'

function getInitials(name) {
  return (name || 'EM')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function EmployeeDetailPage() {
  const { empId: routeEmpId } = useParams()
  const decodedEmpId = routeEmpId ? decodeURIComponent(routeEmpId) : ''

  const [employee, setEmployee] = useState(null)
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadEmployeeDetails() {
      setLoading(true)
      setNotFound(false)
      setErrorMessage('')
      try {
        const [empRes, tasksRes] = await Promise.all([
          fetchEmployeeByIdApi(decodedEmpId),
          fetchTasksApi({ empId: decodedEmpId }),
        ])
        if (!isMounted) return
        setEmployee(empRes.data)
        setTasks(tasksRes.data || [])
      } catch (error) {
        if (!isMounted) return
        if (error?.status === 404) {
          setNotFound(true)
        } else {
          setErrorMessage(
            error?.message || 'Failed to load employee details.',
          )
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    if (decodedEmpId) {
      loadEmployeeDetails()
    }
    return () => {
      isMounted = false
    }
  }, [decodedEmpId])

  const taskStats = useMemo(() => {
    let pending = 0
    let inProgress = 0
    let completed = 0
    for (const task of tasks) {
      if (task.status === 'pending') pending += 1
      else if (task.status === 'in-progress') inProgress += 1
      else if (task.status === 'completed') completed += 1
    }
    return {
      total: tasks.length,
      pending,
      inProgress,
      completed,
    }
  }, [tasks])

  if (loading) {
    return (
      <div className={`p-8 text-center text-xs text-slate-400 ${CARD_SHADOW_CLASS}`}>
        Loading employee profile and tasks...
      </div>
    )
  }

  if (notFound || !employee) {
    return (
      <div className={`p-8 text-center ${CARD_SHADOW_CLASS}`}>
        <p className="text-sm font-semibold text-slate-900">
          {errorMessage || `Employee "${decodedEmpId}" not found.`}
        </p>
        <Link
          to="/employees"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#5b4ef5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4b3ee0]"
        >
          <FiArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Employee Management</span>
        </Link>
      </div>
    )
  }

  const joinedDate = employee.createdAt
    ? new Date(employee.createdAt).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—'

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/employees"
          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition hover:text-slate-900"
        >
          <FiArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Employee Management</span>
        </Link>

        <Link
          to={`/employees/edit/${encodeURIComponent(employee.empId)}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#5b4ef5] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#4b3ee0]"
        >
          <FiEdit2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Edit Employee</span>
        </Link>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700"
        >
          {errorMessage}
        </div>
      )}

      {/* Employee Full Details Card */}
      <div className={`p-5 sm:p-6 ${CARD_SHADOW_CLASS}`}>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#001f5b] to-[#5b4ef5] text-base font-bold text-white shadow-xs">
              {getInitials(employee.name)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900">
                  {employee.name}
                </h1>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#001f5b]">
                  {employee.empId}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                {employee.profile}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-slate-700">
              <FiCheckSquare className="h-3.5 w-3.5 text-[#001f5b]" />
              Tasks: {taskStats.total}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-rose-700">
              <FiClock className="h-3.5 w-3.5" />
              Pending: {taskStats.pending}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-amber-700">
              <FiRefreshCw className="h-3.5 w-3.5" />
              In Progress: {taskStats.inProgress}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">
              <FiCheckCircle className="h-3.5 w-3.5" />
              Completed: {taskStats.completed}
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-xl bg-[#f8faff] p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <FiMail className="h-3 w-3 text-blue-600" aria-hidden="true" />
              Email
            </p>
            <p className="mt-1 truncate text-xs font-semibold text-slate-800">
              {employee.email}
            </p>
          </div>

          <div className="rounded-xl bg-[#f8faff] p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <FiBriefcase
                className="h-3 w-3 text-violet-600"
                aria-hidden="true"
              />
              Profile
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-800">
              {employee.profile}
            </p>
          </div>

          <div className="rounded-xl bg-[#f8faff] p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <FiMapPin
                className="h-3 w-3 text-emerald-600"
                aria-hidden="true"
              />
              Address
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-800">
              {employee.address}
            </p>
          </div>

          <div className="rounded-xl bg-[#f8faff] p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <FiCalendar
                className="h-3 w-3 text-amber-600"
                aria-hidden="true"
              />
              Joined On
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-800">
              {joinedDate}
            </p>
          </div>
        </div>
      </div>

      {/* Employee Assigned Tasks Card */}
      <div className={`p-5 sm:p-6 ${CARD_SHADOW_CLASS}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Assigned Tasks ({tasks.length})
            </h2>
            <p className="text-[11px] text-slate-400">
              All tasks assigned to {employee.name} ({employee.empId})
            </p>
          </div>
          <Link
            to="/tasks/add"
            className="rounded-xl bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-600 hover:text-white"
          >
            + Assign Task
          </Link>
        </div>

        {/* Mobile Cards */}
        <div className="mt-4 space-y-2.5 md:hidden">
          {tasks.map((task) => {
            const statusMeta = getStatusBadgeMeta(task.status)
            return (
              <div
                key={task.taskId}
                className="rounded-xl bg-[#f8faff] p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] font-semibold text-slate-400">
                      {task.taskId}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-900">
                      {task.taskName}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${statusMeta.pillClass}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
                    />
                    {statusMeta.label}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  {task.taskDesc}
                </p>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-slate-400">
                    Due: {task.dueDate}
                  </span>
                  <Link
                    to={`/tasks/edit/${encodeURIComponent(task.taskId)}`}
                    className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-700 shadow-2xs hover:bg-slate-100"
                  >
                    Edit Task
                  </Link>
                </div>
              </div>
            )
          })}

          {tasks.length === 0 && (
            <p className="py-8 text-center text-xs text-slate-400">
              No tasks assigned to this employee yet.
            </p>
          )}
        </div>

        {/* Desktop Table */}
        <div className="mt-4 hidden md:block overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="bg-[#f7f9ff] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="rounded-l-xl px-3.5 py-3 whitespace-nowrap">
                  Task ID
                </th>
                <th className="px-3.5 py-3 whitespace-nowrap">Task Name</th>
                <th className="w-[240px] px-3.5 py-3 whitespace-nowrap">
                  Task Desc
                </th>
                <th className="px-3.5 py-3 whitespace-nowrap">Due Date</th>
                <th className="px-3.5 py-3 whitespace-nowrap">Status</th>
                <th className="rounded-r-xl px-3.5 py-3 text-right whitespace-nowrap">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((task) => {
                const statusMeta = getStatusBadgeMeta(task.status)
                return (
                  <tr
                    key={task.taskId}
                    className="transition hover:bg-[#f8faff]"
                  >
                    <td className="px-3.5 py-3 font-mono text-[11px] font-semibold text-[#001f5b] whitespace-nowrap">
                      {task.taskId}
                    </td>
                    <td className="max-w-[180px] px-3.5 py-3 font-medium text-slate-900">
                      <p title={task.taskName} className="truncate">
                        {task.taskName}
                      </p>
                    </td>
                    <td className="w-[240px] max-w-[240px] px-3.5 py-3 text-slate-500">
                      <p title={task.taskDesc} className="truncate">
                        {task.taskDesc}
                      </p>
                    </td>
                    <td className="px-3.5 py-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {task.dueDate}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusMeta.pillClass}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
                        />
                        {statusMeta.label}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-right whitespace-nowrap">
                      <Link
                        to={`/tasks/edit/${encodeURIComponent(task.taskId)}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-200"
                      >
                        <FiEdit2 className="h-3 w-3" aria-hidden="true" />
                        <span>Edit</span>
                      </Link>
                    </td>
                  </tr>
                )
              })}

              {tasks.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-3.5 py-8 text-center text-xs text-slate-400"
                  >
                    No tasks assigned to this employee yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default EmployeeDetailPage
