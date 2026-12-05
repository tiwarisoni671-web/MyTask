import { useEffect, useMemo, useState } from 'react'
import {
  FiArrowRight,
  FiBarChart2,
  FiCalendar,
  FiCheckCircle,
  FiCheckSquare,
  FiClock,
  FiRefreshCw,
  FiTrendingUp,
  FiUsers,
} from 'react-icons/fi'
import { Link, useOutletContext } from 'react-router-dom'
import {
  fetchDashboardApi,
  fetchEmployeesApi,
  fetchTasksApi,
  updateTaskApi,
} from '../services/api'
import {
  getRegisteredOrg,
  getSession,
  getStatusBadgeMeta,
  TASK_STATUS_OPTIONS,
} from '../utils/workspaceStore'

const INITIAL_METRICS = {
  totalEmployees: 0,
  totalTasks: 0,
  pendingTasks: 0,
  inProgressTasks: 0,
  completedTasks: 0,
  completionRate: 0,
}

const CARD_SURFACE_CLASS =
  'rounded-2xl bg-white shadow-[0_1px_6px_rgba(15,23,42,0.04)]'

function getTodayDateString() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function polarToCartesian(cx, cy, radius, angleInDegrees) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0
  return {
    x: cx + radius * Math.cos(angleInRadians),
    y: cy + radius * Math.sin(angleInRadians),
  }
}

function describeDonutArc(cx, cy, radius, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, radius, endAngle)
  const end = polarToCartesian(cx, cy, radius, startAngle)
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1'
  return [
    'M',
    start.x,
    start.y,
    'A',
    radius,
    radius,
    0,
    largeArcFlag,
    0,
    end.x,
    end.y,
  ].join(' ')
}

function StatCard({
  title,
  value,
  subtitle,
  to,
  iconGradientClass,
  waveStroke,
  waveFill,
  Icon,
}) {
  return (
    <Link
      to={to}
      className={`group relative overflow-hidden p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(15,23,42,0.07)] ${CARD_SURFACE_CLASS}`}
    >
      <div className="relative z-10 flex items-center gap-3.5">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-xs ${iconGradientClass}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold text-slate-500">
            {title}
          </p>
          <p className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900 leading-none">
            {value}
          </p>
        </div>
      </div>

      <div className="relative z-10 mt-3.5 flex items-center justify-between gap-2">
        <p className="truncate text-[11px] font-medium text-slate-400">
          {subtitle}
        </p>
      </div>

      {/* Subtle decorative sparkline matching reference card style */}
      <svg
        viewBox="0 0 120 42"
        fill="none"
        className="pointer-events-none absolute bottom-0 right-0 h-10 w-24 opacity-85"
        aria-hidden="true"
      >
        <path
          d="M4 36 C20 34, 28 18, 42 24 C56 30, 66 10, 84 18 C96 24, 108 8, 120 12 L120 42 L4 42 Z"
          fill={waveFill}
        />
        <path
          d="M4 36 C20 34, 28 18, 42 24 C56 30, 66 10, 84 18 C96 24, 108 8, 120 12"
          stroke={waveStroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </Link>
  )
}

function TaskStatusDonutCard({ metrics, loading, isEmployee }) {
  const [hoveredKey, setHoveredKey] = useState('')

  const segments = useMemo(() => {
    const total = metrics.totalTasks || 0
    const raw = [
      {
        key: 'completed',
        label: 'Completed',
        value: metrics.completedTasks,
        color: '#2563eb',
        dotClass: 'bg-blue-600',
      },
      {
        key: 'in-progress',
        label: 'In Progress',
        value: metrics.inProgressTasks,
        color: '#f59e0b',
        dotClass: 'bg-amber-500',
      },
      {
        key: 'pending',
        label: 'Pending',
        value: metrics.pendingTasks,
        color: '#8b5cf6',
        dotClass: 'bg-violet-500',
      },
    ]

    let currentAngle = 0
    return raw.map((item) => {
      const percent = total > 0 ? Math.round((item.value / total) * 100) : 0
      const sweep = total > 0 ? (item.value / total) * 360 : 0
      const startAngle = currentAngle
      const endAngle = currentAngle + sweep
      currentAngle = endAngle

      return {
        ...item,
        percent,
        startAngle,
        endAngle,
      }
    })
  }, [metrics])

  const activeSegments = segments.filter((s) => s.value > 0)
  const hoveredSegment = segments.find((s) => s.key === hoveredKey) || null

  return (
    <div className={`p-5 ${CARD_SURFACE_CLASS}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <FiBarChart2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {isEmployee
                ? 'My Task Completion'
                : 'Task Status Distribution'}
            </h2>
            <p className="text-[11px] text-slate-400">
              {isEmployee
                ? `You completed ${metrics.completedTasks} of ${metrics.totalTasks} assigned tasks`
                : `${metrics.completedTasks} of ${metrics.totalTasks} tasks completed`}
            </p>
          </div>
        </div>

        <span className="rounded-lg bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
          {metrics.completionRate}% Completed
        </span>
      </div>

      <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="relative flex shrink-0 items-center justify-center">
          <svg
            viewBox="0 0 200 200"
            className="h-40 w-40 sm:h-44 sm:w-44 drop-shadow-[0_2px_6px_rgba(15,23,42,0.06)]"
            role="img"
            aria-label="Task status pie chart"
          >
            <circle
              cx="100"
              cy="100"
              r="72"
              fill="none"
              stroke="#eef2f9"
              strokeWidth="26"
            />
            {metrics.totalTasks > 0 &&
              (activeSegments.length === 1 ? (
                <circle
                  cx="100"
                  cy="100"
                  r="72"
                  fill="none"
                  stroke={activeSegments[0].color}
                  strokeWidth="26"
                  className="cursor-pointer transition-opacity duration-150"
                  onMouseEnter={() => setHoveredKey(activeSegments[0].key)}
                  onMouseLeave={() => setHoveredKey('')}
                />
              ) : (
                activeSegments.map((segment) => {
                  const isHovered = hoveredKey === segment.key
                  return (
                    <path
                      key={segment.key}
                      d={describeDonutArc(
                        100,
                        100,
                        72,
                        segment.startAngle,
                        segment.endAngle,
                      )}
                      fill="none"
                      stroke={segment.color}
                      strokeWidth={isHovered ? '30' : '26'}
                      opacity={hoveredKey && !isHovered ? 0.55 : 1}
                      className="cursor-pointer transition-all duration-150"
                      onMouseEnter={() => setHoveredKey(segment.key)}
                      onMouseLeave={() => setHoveredKey('')}
                    />
                  )
                })
              ))}
          </svg>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xl font-bold tracking-tight text-slate-900">
              {loading
                ? '—'
                : hoveredSegment
                  ? hoveredSegment.value
                  : metrics.totalTasks}
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              {hoveredSegment ? hoveredSegment.label : 'Total Tasks'}
            </span>
          </div>
        </div>

        <div className="w-full flex-1 space-y-3">
          {segments.map((segment) => {
            const isHovered = hoveredKey === segment.key
            return (
              <div
                key={segment.key}
                onMouseEnter={() => setHoveredKey(segment.key)}
                onMouseLeave={() => setHoveredKey('')}
                className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 transition ${
                  isHovered ? 'bg-slate-50' : ''
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${segment.dotClass}`}
                  />
                  <span className="text-xs font-medium text-slate-700">
                    {segment.label}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-900">
                    {loading ? '—' : segment.value}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    ({segment.percent}%)
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function buildTrendSeries(tasks) {
  if (!tasks || tasks.length === 0) {
    return []
  }

  const bucketMap = new Map()
  for (const task of tasks) {
    const rawDate = task.dueDate || ''
    const label = rawDate.length >= 7 ? rawDate.slice(5) : rawDate || 'Task'
    if (!bucketMap.has(label)) {
      bucketMap.set(label, { label, total: 0, completed: 0, sortKey: rawDate })
    }
    const entry = bucketMap.get(label)
    entry.total += 1
    if (task.status === 'completed') {
      entry.completed += 1
    }
  }

  return Array.from(bucketMap.values())
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .slice(-6)
}

function TaskTrendCard({ tasks, loading }) {
  const [hoveredIdx, setHoveredIdx] = useState(null)
  const series = useMemo(() => buildTrendSeries(tasks), [tasks])

  const chartData = useMemo(() => {
    const width = 460
    const height = 185
    const padLeft = 30
    const padRight = 16
    const padTop = 16
    const padBottom = 28
    const innerWidth = width - padLeft - padRight
    const innerHeight = height - padTop - padBottom
    const baseY = padTop + innerHeight

    const maxVal = Math.max(
      2,
      ...series.map((item) => Math.max(item.total, item.completed)),
    )

    const barWidth = 10
    const pairGap = 6
    const count = Math.max(1, series.length)
    const slotWidth = innerWidth / count

    const bars = series.map((item, idx) => {
      const centerX = padLeft + slotWidth * (idx + 0.5)
      const totalHeight =
        item.total > 0 ? Math.max(12, (item.total / maxVal) * innerHeight) : 6
      const completedHeight =
        item.completed > 0
          ? Math.max(12, (item.completed / maxVal) * innerHeight)
          : 6

      return {
        ...item,
        idx,
        centerX,
        totalBar: {
          x: centerX - pairGap / 2 - barWidth,
          y: baseY - totalHeight,
          height: totalHeight,
          isZero: item.total === 0,
        },
        completedBar: {
          x: centerX + pairGap / 2,
          y: baseY - completedHeight,
          height: completedHeight,
          isZero: item.completed === 0,
        },
      }
    })

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      innerHeight,
      baseY,
      maxVal,
      barWidth,
      bars,
    }
  }, [series])

  const hoveredItem =
    hoveredIdx !== null ? chartData.bars[hoveredIdx] || null : null

  return (
    <div className={`p-5 ${CARD_SURFACE_CLASS}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-[#6366f1]">
            <FiTrendingUp className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Task Trend</h2>
            <p className="text-[11px] text-slate-400">
              {hoveredItem
                ? `${hoveredItem.label} • Total: ${hoveredItem.total}, Completed: ${hoveredItem.completed}`
                : 'Total vs completed tasks by due date'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#6366f1]" />
            Total Tasks
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#10b981]" />
            Completed
          </span>
        </div>
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="flex h-44 items-center justify-center text-xs text-slate-400">
            Loading trend chart...
          </div>
        ) : series.length === 0 ? (
          <div className="flex h-44 items-center justify-center rounded-xl bg-slate-50/70 text-xs text-slate-400">
            No tasks yet to display trend.
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${chartData.width} ${chartData.height}`}
            className="h-44 w-full overflow-visible"
            role="img"
            aria-label="Task trend chart"
          >
            {[0, 0.5, 1].map((ratio) => {
              const y = chartData.padTop + chartData.innerHeight * (1 - ratio)
              const tickLabel = Math.round(chartData.maxVal * ratio)
              return (
                <g key={ratio}>
                  <line
                    x1={chartData.padLeft}
                    x2={chartData.width - chartData.padRight}
                    y1={y}
                    y2={y}
                    stroke="#e5e9f2"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={chartData.padLeft - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px]"
                  >
                    {tickLabel}
                  </text>
                </g>
              )
            })}

            {chartData.bars.map((item) => {
              const isDimmed = hoveredIdx !== null && hoveredIdx !== item.idx
              return (
                <g
                  key={item.label}
                  className="cursor-pointer transition-opacity duration-150"
                  opacity={isDimmed ? 0.45 : 1}
                  onMouseEnter={() => setHoveredIdx(item.idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <title>{`${item.label} — Total Tasks: ${item.total}, Completed: ${item.completed}`}</title>
                  <rect
                    x={item.totalBar.x}
                    y={item.totalBar.y}
                    width={chartData.barWidth}
                    height={item.totalBar.height}
                    rx={chartData.barWidth / 2}
                    ry={chartData.barWidth / 2}
                    fill="#6366f1"
                    opacity={item.totalBar.isZero ? 0.22 : 1}
                  />
                  <rect
                    x={item.completedBar.x}
                    y={item.completedBar.y}
                    width={chartData.barWidth}
                    height={item.completedBar.height}
                    rx={chartData.barWidth / 2}
                    ry={chartData.barWidth / 2}
                    fill="#10b981"
                    opacity={item.completedBar.isZero ? 0.22 : 1}
                  />
                  <text
                    x={item.centerX}
                    y={chartData.height - 6}
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px]"
                  >
                    {item.label}
                  </text>
                </g>
              )
            })}
          </svg>
        )}
      </div>
    </div>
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
  const [busyTaskId, setBusyTaskId] = useState('')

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

  const handleStatusChange = async (taskId, nextStatus) => {
    setBusyTaskId(taskId)
    setErrorMessage('')
    try {
      const response = await updateTaskApi(taskId, { status: nextStatus })
      setTasks((prev) =>
        prev.map((task) => (task.taskId === taskId ? response.data : task)),
      )
      const dashboardRes = await fetchDashboardApi(isEmployee ? empId : '')
      setMetrics(dashboardRes.data || INITIAL_METRICS)
    } catch (error) {
      setErrorMessage(error?.message || 'Failed to update task status.')
    } finally {
      setBusyTaskId('')
    }
  }

  const employeeMap = useMemo(
    () => new Map(employees.map((emp) => [emp.empId, emp])),
    [employees],
  )

  const scopedTasks = useMemo(
    () =>
      isEmployee
        ? tasks.filter(
            (task) => task.empId?.toLowerCase() === empId.toLowerCase(),
          )
        : tasks,
    [tasks, isEmployee, empId],
  )

  const todayDate = getTodayDateString()

  const recentTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    const dueTodayTasks = scopedTasks.filter(
      (task) => (task.dueDate || '').slice(0, 10) === todayDate,
    )
    if (!query) return dueTodayTasks
    return dueTodayTasks.filter((task) => {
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
  }, [scopedTasks, todayDate, searchQuery, employeeMap])

  const orgName = isEmployee
    ? session?.orgName || 'My_task Workspace'
    : session?.orgName || registeredOrg?.orgName || 'My_task Workspace'

  const statCards = [
    {
      title: 'Total Employees',
      value: metrics.totalEmployees,
      subtitle: 'Active team members',
      to: '/employees',
      iconGradientClass: 'from-blue-500 to-blue-600',
      waveStroke: '#60a5fa',
      waveFill: 'rgba(96, 165, 250, 0.14)',
      Icon: FiUsers,
    },
    {
      title: 'Total Tasks',
      value: metrics.totalTasks,
      subtitle: 'All tracked tasks',
      to: '/tasks',
      iconGradientClass: 'from-emerald-400 to-teal-500',
      waveStroke: '#34d399',
      waveFill: 'rgba(52, 211, 153, 0.14)',
      Icon: FiCheckSquare,
    },
    {
      title: 'Pending Tasks',
      value: metrics.pendingTasks,
      subtitle: 'Waiting to start',
      to: '/tasks',
      iconGradientClass: 'from-amber-400 to-orange-500',
      waveStroke: '#fb923c',
      waveFill: 'rgba(251, 146, 60, 0.14)',
      Icon: FiClock,
    },
    {
      title: 'In-Progress Tasks',
      value: metrics.inProgressTasks,
      subtitle: 'Currently active',
      to: '/tasks',
      iconGradientClass: 'from-violet-500 to-purple-600',
      waveStroke: '#a78bfa',
      waveFill: 'rgba(167, 139, 250, 0.14)',
      Icon: FiRefreshCw,
    },
    {
      title: 'Completed Tasks',
      value: metrics.completedTasks,
      subtitle: `${metrics.completionRate}% completion rate`,
      to: '/tasks',
      iconGradientClass: 'from-emerald-500 to-green-600',
      waveStroke: '#22c55e',
      waveFill: 'rgba(34, 197, 94, 0.14)',
      Icon: FiCheckCircle,
    },
  ]

  return (
    <div className="space-y-5">
      {/* Top Heading */}
      <div>
        <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
          Dashboard
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          {isEmployee
            ? `Welcome back, ${session?.name || 'Employee'} • ${orgName}`
            : `Workspace overview for ${orgName}`}
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 shadow-sm"
        >
          {errorMessage}
        </div>
      )}

      {/* 5 Summary Stat Cards (Organization Only) */}
      {!isEmployee && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {statCards.map((card) => (
            <StatCard
              key={card.title}
              {...card}
              value={loading ? '—' : card.value}
            />
          ))}
        </div>
      )}

      {/* Middle Row: Donut / Pie Chart + Task Trend Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5">
          <TaskStatusDonutCard
            metrics={metrics}
            loading={loading}
            isEmployee={isEmployee}
          />
        </div>
        <div className="lg:col-span-7">
          <TaskTrendCard tasks={scopedTasks} loading={loading} />
        </div>
      </div>

      {/* Bottom Row: Recent Tasks Table Card */}
      <div className={`p-5 ${CARD_SURFACE_CLASS}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <FiCheckSquare className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                {isEmployee ? 'My Tasks Due Today' : 'Tasks Due Today'}
              </h2>
              <p className="text-[11px] text-slate-400">
                Tasks with due date today ({todayDate})
              </p>
            </div>
          </div>

          <Link
            to="/tasks"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-600 hover:text-white"
          >
            <span>View All Tasks</span>
            <FiArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <p className="py-10 text-center text-xs text-slate-400">
            Loading today&apos;s tasks...
          </p>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="mt-4 space-y-2.5 md:hidden">
              {recentTasks.map((task) => {
                const statusMeta = getStatusBadgeMeta(task.status)
                const assignedEmp = employeeMap.get(task.empId)
                return (
                  <div
                    key={task.taskId}
                    className="rounded-xl bg-[#f8faff] p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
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
                      {isEmployee ? (
                        <select
                          aria-label={`Update status for ${task.taskName}`}
                          disabled={busyTaskId === task.taskId}
                          value={task.status}
                          onChange={(e) =>
                            handleStatusChange(task.taskId, e.target.value)
                          }
                          className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5b4ef5]/35 disabled:opacity-60 cursor-pointer"
                        >
                          {TASK_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${statusMeta.pillClass}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
                          />
                          {statusMeta.label}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[10px] text-slate-500">
                      <FiCalendar className="h-3 w-3" aria-hidden="true" />
                      Due: {task.dueDate}
                    </p>
                  </div>
                )
              })}

              {recentTasks.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-400">
                  No tasks due today.
                </p>
              )}
            </div>

            {/* Desktop Clean Table */}
            <div className="mt-4 hidden md:block overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead>
                  <tr className="bg-[#f7f9ff] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="rounded-l-xl px-3.5 py-3">Task ID</th>
                    <th className="px-3.5 py-3">Emp ID</th>
                    <th className="px-3.5 py-3">Task Name</th>
                    <th className="px-3.5 py-3">Due Date</th>
                    <th className="rounded-r-xl px-3.5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentTasks.map((task) => {
                    const statusMeta = getStatusBadgeMeta(task.status)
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
                          <span className="font-mono text-[11px] font-medium text-slate-700">
                            {task.empId}
                          </span>
                          {assignedEmp && (
                            <p className="text-[10px] text-slate-400">
                              {assignedEmp.name}
                            </p>
                          )}
                        </td>
                        <td className="px-3.5 py-3 font-medium text-slate-900">
                          {task.taskName}
                        </td>
                        <td className="px-3.5 py-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <FiCalendar
                              className="h-3.5 w-3.5 text-slate-400"
                              aria-hidden="true"
                            />
                            {task.dueDate}
                          </span>
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          {isEmployee ? (
                            <select
                              aria-label={`Update status for ${task.taskName}`}
                              disabled={busyTaskId === task.taskId}
                              value={task.status}
                              onChange={(e) =>
                                handleStatusChange(task.taskId, e.target.value)
                              }
                              className="rounded-lg bg-[#f7f9ff] px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5b4ef5]/35 disabled:opacity-60 cursor-pointer"
                            >
                              {TASK_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusMeta.pillClass}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
                              />
                              {statusMeta.label}
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}

                  {recentTasks.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-3.5 py-8 text-center text-xs text-slate-400"
                      >
                        No tasks due today.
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
