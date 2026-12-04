import { useEffect, useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  fetchDashboardApi,
  fetchEmployeesApi,
  fetchTasksApi,
} from '../services/api'
import {
  getRegisteredOrg,
  getSession,
  getStatusBadgeMeta,
} from '../utils/workspaceStore'

const INITIAL_METRICS = {
  totalEmployees: 0,
  totalTasks: 0,
  pendingTasks: 0,
  inProgressTasks: 0,
  completedTasks: 0,
  completionRate: 0,
}

function StatCard({ title, value, subtitle, to, accentClass, icon }) {
  return (
    <Link
      to={to}
      className="group rounded-2xl border border-[#10255d] bg-white p-4 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-slate-500">{title}</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-[10px] font-medium text-slate-400">
            {subtitle}
          </p>
        </div>
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${accentClass}`}
        >
          {icon}
        </div>
      </div>
    </Link>
  )
}

function Dashboard() {
  const { searchQuery = '' } = useOutletContext() ?? {}
  const session = getSession()
  const registeredOrg = getRegisteredOrg()
  const isEmployee = session?.role === 'employee'
  const empId = session?.empId || ''

  const [metrics, setMetrics] = useState(INITIAL_METRICS)
  const [tasks, setTasks] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadDashboard() {
      setLoading(true)
      setErrorMessage('')
      try {
        const [dashboardRes, tasksRes, employeesRes] = await Promise.all([
          fetchDashboardApi(isEmployee ? empId : ''),
          fetchTasksApi(isEmployee ? { empId } : {}),
          fetchEmployeesApi(),
        ])
        if (!isMounted) return
        setMetrics(dashboardRes.data || INITIAL_METRICS)
        setTasks(tasksRes.data || [])
        setEmployees(employeesRes.data || [])
      } catch (error) {
        if (isMounted) {
          setErrorMessage(error?.message || 'Failed to load dashboard data.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadDashboard()
    return () => {
      isMounted = false
    }
  }, [isEmployee, empId])

  const employeeMap = useMemo(
    () => new Map(employees.map((emp) => [emp.empId, emp])),
    [employees],
  )

  const recentTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    const filtered = !query
      ? tasks
      : tasks.filter((task) => {
          const empName = employeeMap.get(task.empId)?.name?.toLowerCase() || ''
          const statusLabel = getStatusBadgeMeta(task.status).label.toLowerCase()
          return (
            task.taskId.toLowerCase().includes(query) ||
            task.empId.toLowerCase().includes(query) ||
            empName.includes(query) ||
            task.taskName.toLowerCase().includes(query) ||
            task.dueDate.toLowerCase().includes(query) ||
            task.status.toLowerCase().includes(query) ||
            statusLabel.includes(query)
          )
        })
    return filtered.slice(0, 5)
  }, [tasks, searchQuery, employeeMap])

  const orgName =
    registeredOrg?.orgName || session?.orgName || 'My_task Workspace'

  const statCards = [
    {
      title: 'Total Employees',
      value: metrics.totalEmployees,
      subtitle: 'Active team members',
      to: isEmployee ? '/tasks' : '/employees',
      accentClass: 'bg-blue-50 text-[#10255d]',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          className="h-4.5 w-4.5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"
          />
        </svg>
      ),
    },
    {
      title: 'Total Tasks',
      value: metrics.totalTasks,
      subtitle: isEmployee ? 'Assigned to you' : 'All tracked tasks',
      to: '/tasks',
      accentClass: 'bg-violet-50 text-[#5b4ef5]',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          className="h-4.5 w-4.5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25Z"
          />
        </svg>
      ),
    },
    {
      title: 'Pending Tasks',
      value: metrics.pendingTasks,
      subtitle: 'Waiting to start',
      to: '/tasks',
      accentClass: 'bg-rose-50 text-rose-600',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          className="h-4.5 w-4.5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
          />
        </svg>
      ),
    },
    {
      title: 'In-Progress Tasks',
      value: metrics.inProgressTasks,
      subtitle: 'Currently active',
      to: '/tasks',
      accentClass: 'bg-amber-50 text-amber-600',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          className="h-4.5 w-4.5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
          />
        </svg>
      ),
    },
    {
      title: 'Completed Tasks',
      value: metrics.completedTasks,
      subtitle: `${metrics.completionRate}% completion rate`,
      to: '/tasks',
      accentClass: 'bg-emerald-50 text-emerald-600',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          className="h-4.5 w-4.5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
          />
        </svg>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
          Dashboard
        </h1>
        <p className="text-[11px] text-slate-400">
          {isEmployee
            ? `Welcome back, ${session?.name || 'Employee'} • ${orgName}`
            : `Workspace summary for ${orgName}`}
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
        >
          {errorMessage}
        </div>
      )}

      {/* 5 Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        {statCards.map((card) => (
          <StatCard
            key={card.title}
            {...card}
            value={loading ? '—' : card.value}
          />
        ))}
      </div>

      {/* Completion Progress Bar Card */}
      <div className="rounded-2xl border border-[#10255d] bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Task Completion Progress
            </h2>
            <p className="text-[11px] text-slate-400">
              {metrics.completedTasks} of {metrics.totalTasks} tasks completed
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200/80">
            {metrics.completionRate}%
          </span>
        </div>

        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#5b4ef5] to-emerald-500 transition-all duration-300"
            style={{ width: `${metrics.completionRate}%` }}
          />
        </div>
      </div>

      {/* Recent Tasks Card */}
      <div className="rounded-2xl border border-[#10255d] bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {isEmployee ? 'My Recent Tasks' : 'Recent Tasks'}
            </h2>
            <p className="text-[11px] text-slate-400">
              Quick snapshot of latest task status and due dates
            </p>
          </div>
          <Link
            to="/tasks"
            className="rounded-xl border border-[#10255d]/50 px-3 py-1.5 text-[11px] font-semibold text-[#10255d] transition hover:bg-slate-50"
          >
            View All Tasks →
          </Link>
        </div>

        {loading ? (
          <p className="py-8 text-center text-xs text-slate-400">
            Loading recent tasks...
          </p>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="mt-4 space-y-2.5 md:hidden">
              {recentTasks.map((task) => {
                const statusMeta = getStatusBadgeMeta(task.status)
                const assignedEmp = employeeMap.get(task.empId)
                return (
                  <div
                    key={task.taskId}
                    className="rounded-xl border border-[#10255d]/60 bg-slate-50/70 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] font-semibold text-slate-400">
                          {task.taskId} • {task.empId}
                          {assignedEmp ? ` (${assignedEmp.name})` : ''}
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
                    <p className="mt-1.5 font-mono text-[10px] text-slate-500">
                      Due: {task.dueDate}
                    </p>
                  </div>
                )
              })}

              {recentTasks.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-400">
                  No tasks found.
                </p>
              )}
            </div>

            {/* Desktop Table */}
            <div className="mt-4 hidden md:block overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead>
                  <tr className="border-y border-[#10255d]/25 bg-[#f8f9fc] text-[11px] font-semibold text-slate-500">
                    <th className="px-3 py-2.5">Task ID</th>
                    <th className="px-3 py-2.5">Emp ID</th>
                    <th className="px-3 py-2.5">Task Name</th>
                    <th className="px-3 py-2.5">Due Date</th>
                    <th className="px-3 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#10255d]/15">
                  {recentTasks.map((task) => {
                    const statusMeta = getStatusBadgeMeta(task.status)
                    const assignedEmp = employeeMap.get(task.empId)
                    return (
                      <tr key={task.taskId} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 font-mono text-[11px] font-medium text-slate-700 whitespace-nowrap">
                          {task.taskId}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span className="font-mono text-[11px] font-medium text-slate-700">
                            {task.empId}
                          </span>
                          {assignedEmp && (
                            <p className="text-[10px] text-slate-400">
                              {assignedEmp.name}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-medium text-slate-900">
                          {task.taskName}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          {task.dueDate}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusMeta.pillClass}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
                            />
                            {statusMeta.label}
                          </span>
                        </td>
                      </tr>
                    )
                  })}

                  {recentTasks.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-3 py-6 text-center text-xs text-slate-400"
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

export default Dashboard
