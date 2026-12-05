import { useEffect, useState } from 'react'
import {
  FiBriefcase,
  FiCalendar,
  FiEdit2,
  FiMail,
  FiMapPin,
  FiX,
} from 'react-icons/fi'
import { fetchEmployeeByIdApi } from '../services/api'

const DETAIL_CARD_SHADOW =
  'rounded-xl bg-[#f8faff] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)]'

function getInitials(name) {
  return (name || 'EM')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function ViewEmployeeModalInner({ employee: initialEmployee, onClose, onEdit }) {
  const [employee, setEmployee] = useState(initialEmployee)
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
      try {
        const empRes = await fetchEmployeeByIdApi(initialEmployee.empId)
        if (!isMounted) return
        if (empRes.data) setEmployee(empRes.data)
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error?.message || 'Failed to load employee details.',
          )
        }
      }
    }

    loadDetails()
    return () => {
      isMounted = false
    }
  }, [initialEmployee.empId])

  const joinedDate = employee.createdAt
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
      aria-labelledby="view-employee-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-[0_10px_28px_-8px_rgba(15,23,42,0.16)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Gradient Modal Header */}
        <div className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-r from-[#f3f6ff] via-[#f8faff] to-[#eef2ff] px-5 sm:px-6 py-4 sm:py-5">
          <div className="pointer-events-none -right-8 -top-10 absolute h-32 w-32 rounded-full bg-indigo-200/35 blur-xl" />

          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-[#5b4ef5] text-sm font-bold text-white shadow-xs">
                {getInitials(employee.name)}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="view-employee-modal-title"
                    className="truncate text-base sm:text-lg font-bold tracking-tight text-slate-900"
                  >
                    {employee.name}
                  </h2>
                  <span className="rounded-full bg-blue-100/80 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#001f5b]">
                    {employee.empId}
                  </span>
                  {employee.orgId && (
                    <span className="rounded-full bg-violet-100/80 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-violet-700">
                      Org: {employee.orgId}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {employee.profile}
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

        {/* Body: Full Employee Details */}
        <div className="max-h-[72dvh] overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {errorMessage}
            </div>
          )}

          {/* Employee Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className={DETAIL_CARD_SHADOW}>
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <FiMail className="h-3 w-3 text-blue-600" aria-hidden="true" />
                Email
              </p>
              <p
                title={employee.email}
                className="mt-1.5 truncate text-xs font-semibold text-slate-800"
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
              <p className="mt-1.5 text-xs font-semibold text-slate-800">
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
              <p className="mt-1.5 text-xs font-semibold text-slate-800">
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
              <p className="mt-1.5 text-xs font-semibold text-slate-800">
                {joinedDate}
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 bg-white px-5 sm:px-6 py-3.5">
          {onEdit && (
            <button
              type="button"
              onClick={() => {
                onClose()
                onEdit(employee)
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 cursor-pointer"
            >
              <FiEdit2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit Employee</span>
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

function ViewEmployeeModal({ employee, onClose, onEdit }) {
  if (!employee) return null

  return (
    <ViewEmployeeModalInner
      key={employee.empId}
      employee={employee}
      onClose={onClose}
      onEdit={onEdit}
    />
  )
}

export default ViewEmployeeModal
