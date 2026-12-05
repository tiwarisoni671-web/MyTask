import { useEffect, useMemo, useState } from 'react'
import { FiEdit2, FiEye, FiPlus, FiTrash2 } from 'react-icons/fi'
import {
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
} from 'react-router-dom'
import AddEmployeeModal from '../component/AddEmployeeModal'
import ViewEmployeeModal from '../component/ViewEmployeeModal'
import { deleteEmployeeApi, fetchEmployeesApi } from '../services/api'
import { showConfirmAlert } from '../utils/confirmAlert'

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
  const { empId: routeEmpId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [deletingId, setDeletingId] = useState('')
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState(null)
  const [viewingEmployee, setViewingEmployee] = useState(null)

  const decodedRouteEmpId = routeEmpId ? decodeURIComponent(routeEmpId) : ''
  const isAddRoute = location.pathname === '/employees/add'
  const isBareEditRoute = location.pathname === '/employees/edit'
  const routeEditingEmployee = !loading
    ? decodedRouteEmpId
      ? employees.find(
          (emp) => emp.empId.toLowerCase() === decodedRouteEmpId.toLowerCase(),
        ) || null
      : isBareEditRoute
        ? employees[0] || null
        : null
    : null
  const activeEmployeeToEdit = editingEmployee || routeEditingEmployee
  const isModalOpen =
    addModalOpen || isAddRoute || Boolean(activeEmployeeToEdit)
  const routeNotFoundMessage =
    !loading && decodedRouteEmpId && !routeEditingEmployee
      ? `Employee "${decodedRouteEmpId}" not found.`
      : ''

  const handleCloseFormModal = () => {
    setAddModalOpen(false)
    setEditingEmployee(null)
    if (isAddRoute || isBareEditRoute || decodedRouteEmpId) {
      navigate('/employees', { replace: true })
    }
  }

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
    const targetEmployee = employees.find((emp) => emp.empId === empId)
    const employeeLabel = targetEmployee?.name
      ? `${targetEmployee.name} (${empId})`
      : empId

    const confirmed = await showConfirmAlert({
      title: 'Delete Employee?',
      text: `Are you sure you want to delete ${employeeLabel}? This action cannot be undone.`,
      confirmText: 'Yes, Delete',
      cancelText: 'Cancel',
      icon: 'warning',
      variant: 'danger',
    })
    if (!confirmed) return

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
    <div className="space-y-5">
      <div>
        <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
          Employee Management
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Add, view, edit, and manage employees in your organization
        </p>
      </div>

      <div className="rounded-2xl bg-white p-5 sm:p-6 shadow-[0_1px_6px_rgba(15,23,42,0.04)]">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#5b4ef5] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#4b3ee0] cursor-pointer"
          >
            <FiPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Employee</span>
          </button>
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
            Loading employees...
          </p>
        ) : (
          <>
            {/* Mobile Card View (Borderless with Side Shadow) */}
            <div className="mt-4 space-y-3 md:hidden">
              {filteredEmployees.map((emp) => (
                <div
                  key={emp.empId}
                  className="rounded-xl bg-[#f8faff] p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-[11px] font-bold text-violet-700">
                        {getInitials(emp.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] font-semibold text-slate-400">
                          {emp.empId}
                        </p>
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {emp.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {emp.email}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-violet-50 px-2.5 py-0.5 text-[10px] font-semibold text-violet-700">
                      {emp.profile}
                    </span>
                  </div>

                  <p className="mt-2 text-[11px] text-slate-500">
                    {emp.address}
                  </p>

                  <div className="mt-3 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setViewingEmployee(emp)}
                      aria-label={`View ${emp.name}`}
                      title="View"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition hover:bg-blue-600 hover:text-white cursor-pointer"
                    >
                      <FiEye className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingEmployee(emp)}
                      aria-label={`Edit ${emp.name}`}
                      title="Edit"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-2xs transition hover:bg-slate-100 cursor-pointer"
                    >
                      <FiEdit2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === emp.empId}
                      onClick={() => handleDelete(emp.empId)}
                      aria-label={`Delete ${emp.name}`}
                      title="Delete"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 transition hover:bg-rose-600 hover:text-white disabled:opacity-60 cursor-pointer"
                    >
                      <FiTrash2 className="h-3.5 w-3.5" aria-hidden="true" />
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

            {/* Tablet & Desktop Adjusted Borderless Table */}
            <div className="mt-5 hidden md:block overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead>
                  <tr className="bg-[#f7f9ff] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="rounded-l-xl px-3.5 py-3 whitespace-nowrap">
                      Emp ID
                    </th>
                    <th className="px-3.5 py-3 whitespace-nowrap">Name</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">Email</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">Profile</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">Address</th>
                    <th className="rounded-r-xl px-3.5 py-3 text-right whitespace-nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEmployees.map((emp) => (
                    <tr
                      key={emp.empId}
                      className="transition hover:bg-[#f8faff]"
                    >
                      <td className="px-3.5 py-3 font-mono text-[11px] font-semibold text-[#001f5b] whitespace-nowrap">
                        {emp.empId}
                      </td>
                      <td className="px-3.5 py-3 font-medium text-slate-900 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet-100 text-[10px] font-bold text-violet-700">
                            {getInitials(emp.name)}
                          </div>
                          <span>{emp.name}</span>
                        </div>
                      </td>
                      <td className="max-w-[220px] px-3.5 py-3 text-slate-600">
                        <p title={emp.email} className="truncate">
                          {emp.email}
                        </p>
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[10px] font-semibold text-violet-700">
                          {emp.profile}
                        </span>
                      </td>
                      <td className="max-w-[180px] px-3.5 py-3 text-slate-500">
                        <p title={emp.address} className="truncate">
                          {emp.address}
                        </p>
                      </td>
                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingEmployee(emp)}
                            aria-label={`View ${emp.name}`}
                            title="View"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition hover:bg-blue-600 hover:text-white cursor-pointer"
                          >
                            <FiEye className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingEmployee(emp)}
                            aria-label={`Edit ${emp.name}`}
                            title="Edit"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700 transition hover:bg-slate-200 cursor-pointer"
                          >
                            <FiEdit2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === emp.empId}
                            onClick={() => handleDelete(emp.empId)}
                            aria-label={`Delete ${emp.name}`}
                            title="Delete"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600 transition hover:bg-rose-600 hover:text-white disabled:opacity-60 cursor-pointer"
                          >
                            <FiTrash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredEmployees.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-3.5 py-8 text-center text-xs text-slate-400"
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

      <AddEmployeeModal
        isOpen={isModalOpen}
        existingEmployees={employees}
        employeeToEdit={activeEmployeeToEdit}
        onClose={handleCloseFormModal}
        onCreated={(createdEmployee) => {
          if (createdEmployee) {
            setEmployees((prev) => [createdEmployee, ...prev])
          }
          refreshWorkspace?.()
        }}
        onUpdated={(updatedEmployee) => {
          if (updatedEmployee) {
            setEmployees((prev) =>
              prev.map((emp) =>
                emp.id === updatedEmployee.id ? updatedEmployee : emp,
              ),
            )
          }
          refreshWorkspace?.()
        }}
      />

      <ViewEmployeeModal
        employee={viewingEmployee}
        onClose={() => setViewingEmployee(null)}
        onEdit={(emp) => setEditingEmployee(emp)}
      />
    </div>
  )
}

export default EmployeeManagement
