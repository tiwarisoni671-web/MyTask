import { useEffect, useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { deleteEmployeeApi, fetchEmployeesApi } from '../services/api'

function getInitials(name) {
  return (name || 'EM')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function EmployeeManagement() {
  const { searchQuery = '', refreshWorkspace } = useOutletContext() ?? {}
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [deletingId, setDeletingId] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadEmployees() {
      setLoading(true)
      setErrorMessage('')
      try {
        const response = await fetchEmployeesApi()
        if (isMounted) {
          setEmployees(response.data || [])
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(error?.message || 'Failed to load employees.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadEmployees()
    return () => {
      isMounted = false
    }
  }, [])

  const filteredEmployees = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return employees
    return employees.filter(
      (emp) =>
        emp.empId.toLowerCase().includes(query) ||
        emp.name.toLowerCase().includes(query) ||
        emp.email.toLowerCase().includes(query) ||
        emp.profile.toLowerCase().includes(query),
    )
  }, [employees, searchQuery])

  const handleDelete = async (empId) => {
    setDeletingId(empId)
    setErrorMessage('')
    try {
      await deleteEmployeeApi(empId)
      setEmployees((prev) => prev.filter((emp) => emp.empId !== empId))
      refreshWorkspace?.()
    } catch (error) {
      setErrorMessage(error?.message || 'Failed to delete employee.')
    } finally {
      setDeletingId('')
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          Employee Management
        </h1>
        <p className="text-[11px] text-slate-400">
          Add, edit, and manage employees in your organization
        </p>
      </div>

      <div className="rounded-2xl border border-[#10255d] bg-white p-4 shadow-2xs dark:border-blue-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              All Employees ({employees.length})
            </h2>
            <p className="text-[11px] text-slate-400">
              Fields: Emp ID, Name, Email, Password, Address, Profile
            </p>
          </div>
          <Link
            to="/employees/add"
            className="rounded-xl bg-[#5b4ef5] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#4b3ee0]"
          >
            + Add Employee
          </Link>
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
            Loading employees...
          </p>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="mt-4 space-y-2.5 md:hidden">
              {filteredEmployees.map((emp) => (
                <div
                  key={emp.empId}
                  className="rounded-xl border border-[#10255d]/60 bg-slate-50/70 p-3 dark:border-blue-800 dark:bg-slate-800/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-[11px] font-bold text-violet-700 dark:bg-violet-950/80 dark:text-violet-300">
                        {getInitials(emp.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] font-semibold text-slate-400">
                          {emp.empId}
                        </p>
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                          {emp.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {emp.email}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-violet-50 px-2.5 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
                      {emp.profile}
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                    {emp.address}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <Link
                      to={`/employees/edit/${encodeURIComponent(emp.empId)}`}
                      className="flex-1 rounded-lg border border-[#10255d]/60 bg-white py-1.5 text-center text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-blue-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      disabled={deletingId === emp.empId}
                      onClick={() => handleDelete(emp.empId)}
                      className="flex-1 rounded-lg border border-rose-200 bg-rose-50 py-1.5 text-[11px] font-medium text-rose-600 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-400 cursor-pointer"
                    >
                      {deletingId === emp.empId ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              ))}

              {filteredEmployees.length === 0 && (
                <p className="py-8 text-center text-xs text-slate-400">
                  No employees found.
                </p>
              )}
            </div>

            {/* Tablet & Desktop Table View */}
            <div className="mt-4 hidden md:block overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-y border-[#10255d]/25 bg-[#f8f9fc] text-[11px] font-semibold text-slate-500 dark:border-blue-800/70 dark:bg-slate-800/70 dark:text-slate-400">
                    <th className="px-3 py-2.5">Emp ID</th>
                    <th className="px-3 py-2.5">Name</th>
                    <th className="px-3 py-2.5">Email</th>
                    <th className="px-3 py-2.5">Profile</th>
                    <th className="px-3 py-2.5">Address</th>
                    <th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#10255d]/15 dark:divide-blue-800/50">
                  {filteredEmployees.map((emp) => (
                    <tr
                      key={emp.empId}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-3 py-2.5 font-mono text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        {emp.empId}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-white">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet-100 text-[10px] font-bold text-violet-700 dark:bg-violet-950/80 dark:text-violet-300">
                            {getInitials(emp.name)}
                          </div>
                          <span>{emp.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">
                        {emp.email}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
                          {emp.profile}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-500 dark:text-slate-400">
                        {emp.address}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/employees/edit/${encodeURIComponent(emp.empId)}`}
                            className="rounded-lg border border-[#10255d]/60 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-blue-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            disabled={deletingId === emp.empId}
                            onClick={() => handleDelete(emp.empId)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-400 dark:hover:bg-rose-900/60 cursor-pointer"
                          >
                            {deletingId === emp.empId ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredEmployees.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-3 py-8 text-center text-xs text-slate-400"
                      >
                        No employees found.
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

export default EmployeeManagement
