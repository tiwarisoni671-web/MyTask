import { useEffect, useState } from 'react'
import {
  FiBriefcase,
  FiCalendar,
  FiCheckSquare,
  FiCreditCard,
  FiEdit2,
  FiFileText,
  FiMail,
  FiMapPin,
  FiX,
} from 'react-icons/fi'
import { fetchEmployeeByIdApi, fetchTaskByIdApi } from '../services/api'
import { getStatusBadgeMeta } from '../utils/workspaceStore'

const SECTION_CARD_SHADOW =
  'rounded-2xl bg-[#f8faff] p-4 shadow-[0_1px_5px_rgba(15,23,42,0.04)]'
const DETAIL_CARD_SHADOW =
  'rounded-xl bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]'

function getInitials(name) {
  return (name || 'EM')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function ViewTaskModalInner({
  initialTask,
  initialEmployee,
  isEmployee,
  onClose,
  onEdit,
}) {
  const [task, setTask] = useState(initialTask)
  const [employee, setEmployee] = useState(initialEmployee || null)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('keydown', handleEscape)
    }
  }, [onClose])

  useEffect(() => {
    let isMounted = true

    async function loadDetails() {
      setErrorMessage('')
      const [taskResult, empResult] = await Promise.allSettled([
        fetchTaskByIdApi(initialTask.taskId),
        initialTask.empId
          ? fetchEmployeeByIdApi(initialTask.empId)
          : Promise.resolve({ data: null }),
      ])
      if (!isMounted) return

      if (taskResult.status === 'fulfilled' && taskResult.value?.data) {
        setTask(taskResult.value.data)
      } else if (taskResult.status === 'rejected') {
        setErrorMessage(
          taskResult.reason?.message || 'Failed to refresh task details.',
        )
      }

      if (empResult.status === 'fulfilled' && empResult.value?.data) {
        setEmployee(empResult.value.data)
      }
    }

    loadDetails()
    return () => {
      isMounted = false
    }
  }, [initialTask.taskId, initialTask.empId])

  const statusMeta = getStatusBadgeMeta(task.status)
  const joinedDate = employee?.createdAt
    ? new Date(employee.createdAt).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="view-task-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-[0_10px_28px_-8px_rgba(15,23,42,0.16)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Gradient Modal Header */}
        <div className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-r from-[#f3f6ff] via-[#f8faff] to-[#eef2ff] px-5 sm:px-6 py-4 sm:py-5">
          <div className="pointer-events-none -right-8 -top-10 absolute h-32 w-32 rounded-full bg-indigo-200/35 blur-xl" />

          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-[#5b4ef5] text-white shadow-xs">
                <FiCheckSquare className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="view-task-modal-title"
                    className="truncate text-base sm:text-lg font-bold tracking-tight text-slate-900"
                  >
                    {task.taskName}
                  </h2>
                  <span className="rounded-full bg-blue-100/80 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#001f5b]">
                    {task.taskId}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${statusMeta.pillClass}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
                    />
                    {statusMeta.label}
                  </span>
                </div>
                <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
                  <FiCalendar className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                  Due Date: {task.dueDate}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-slate-500 shadow-2xs transition hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              <FiX className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body: Employee Details + Task Details */}
        <div className="max-h-[72dvh] overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {errorMessage}
            </div>
          )}

          {/* Assigned Employee Details */}
          <div className={SECTION_CARD_SHADOW}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
                  {getInitials(employee?.name || task.empId)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-sm font-semibold text-slate-900">
                      {employee?.name || task.empId}
                    </h3>
                    <span className="rounded-full bg-blue-100/80 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#001f5b]">
                      {task.empId}
                    </span>
                    {task.orgId && (
                      <span className="rounded-full bg-violet-100/80 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-violet-700">
                        Org: {task.orgId}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Assigned Employee Details
                  </p>
                </div>
              </div>

              {employee?.profile && (
                <span className="rounded-full bg-violet-100/80 px-3 py-1 text-[10px] font-semibold text-violet-700">
                  {employee.profile}
                </span>
              )}
            </div>

            {employee ? (
              <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className={DETAIL_CARD_SHADOW}>
                  <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    <FiMail
                      className="h-3 w-3 text-blue-600"
                      aria-hidden="true"
                    />
                    Email
                  </p>
                  <p
                    title={employee.email}
                    className="mt-1 truncate text-xs font-semibold text-slate-800"
                  >
                    {employee.email}
                  </p>
                </div>

                <div className={DETAIL_CARD_SHADOW}>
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

                <div className={DETAIL_CARD_SHADOW}>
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

                <div className={DETAIL_CARD_SHADOW}>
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
            ) : (
              <p className={`mt-3 text-xs text-slate-400 ${DETAIL_CARD_SHADOW}`}>
                Employee details unavailable for {task.empId}.
              </p>
            )}
          </div>

          {/* Task Details */}
          <div className={SECTION_CARD_SHADOW}>
            <h3 className="text-sm font-semibold text-slate-900">
              Task Details
            </h3>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className={DETAIL_CARD_SHADOW}>
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <FiCreditCard
                    className="h-3 w-3 text-blue-600"
                    aria-hidden="true"
                  />
                  Task ID
                </p>
                <p className="mt-1 font-mono text-xs font-semibold text-[#001f5b]">
                  {task.taskId}
                </p>
              </div>

              <div className={DETAIL_CARD_SHADOW}>
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <FiCalendar
                    className="h-3 w-3 text-amber-600"
                    aria-hidden="true"
                  />
                  Due Date
                </p>
                <p className="mt-1 font-mono text-xs font-semibold text-slate-800">
                  {task.dueDate}
                </p>
              </div>

              <div className={DETAIL_CARD_SHADOW}>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Status
                </p>
                <div className="mt-1">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${statusMeta.pillClass}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
                    />
                    {statusMeta.label}
                  </span>
                </div>
              </div>
            </div>

            <div className={`mt-3 ${DETAIL_CARD_SHADOW}`}>
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <FiFileText
                  className="h-3 w-3 text-indigo-600"
                  aria-hidden="true"
                />
                Task Desc
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700 break-words whitespace-pre-wrap">
                {task.taskDesc}
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 bg-white px-5 sm:px-6 py-3.5">
          {!isEmployee && onEdit && (
            <button
              type="button"
              onClick={() => {
                onClose()
                onEdit(task)
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 cursor-pointer"
            >
              <FiEdit2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit Task</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-gradient-to-r from-blue-600 to-[#5b4ef5] px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-95 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

function ViewTaskModal({ task, employee, isEmployee, onClose, onEdit }) {
  if (!task) return null

  return (
    <ViewTaskModalInner
      key={task.taskId}
      initialTask={task}
      initialEmployee={employee}
      isEmployee={isEmployee}
      onClose={onClose}
      onEdit={onEdit}
    />
  )
}

export default ViewTaskModal
