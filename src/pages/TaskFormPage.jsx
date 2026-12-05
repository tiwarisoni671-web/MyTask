import { useEffect, useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import {
  createTaskApi,
  fetchEmployeesApi,
  fetchTaskByIdApi,
  fetchTasksApi,
  replaceTaskApi,
  updateTaskApi,
} from '../services/api'
import { getInputClassName } from '../utils/formHelpers'
import { generateNextTaskId, TASK_STATUS_OPTIONS } from '../utils/workspaceStore'

const EMPTY_TASK_FORM = {
  taskId: '',
  empId: '',
  taskName: '',
  taskDesc: '',
  dueDate: '',
  status: 'pending',
}

const VALID_STATUS_VALUES = new Set(TASK_STATUS_OPTIONS.map((opt) => opt.value))

function validateTaskForm(values) {
  const errors = {}

  if (!values.taskId.trim()) {
    errors.taskId = 'Task ID is required.'
  }

  if (!values.empId.trim()) {
    errors.empId = 'Please select an employee.'
  }

  if (!values.taskName.trim()) {
    errors.taskName = 'Task name is required.'
  }

  if (!values.taskDesc.trim()) {
    errors.taskDesc = 'Task description is required.'
  }

  if (!values.dueDate) {
    errors.dueDate = 'Due date is required.'
  }

  if (!VALID_STATUS_VALUES.has(values.status)) {
    errors.status = 'Select a valid status.'
  }

  return errors
}

function TaskFormInner({ decodedTaskId }) {
  const navigate = useNavigate()
  const { refreshWorkspace } = useOutletContext() ?? {}
  const isEditing = Boolean(decodedTaskId)

  const [formData, setFormData] = useState(EMPTY_TASK_FORM)
  const [initialData, setInitialData] = useState(null)
  const [employees, setEmployees] = useState([])
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function loadInitialData() {
      setLoading(true)
      setNotFound(false)
      setSubmitError('')

      try {
        if (isEditing) {
          const [taskRes, employeesRes] = await Promise.all([
            fetchTaskByIdApi(decodedTaskId),
            fetchEmployeesApi(),
          ])
          if (!isMounted) return
          const task = taskRes.data
          const loaded = {
            taskId: task.taskId,
            empId: task.empId,
            taskName: task.taskName,
            taskDesc: task.taskDesc,
            dueDate: task.dueDate,
            status: task.status,
          }
          setEmployees(employeesRes.data || [])
          setInitialData(loaded)
          setFormData(loaded)
        } else {
          const [tasksRes, employeesRes] = await Promise.all([
            fetchTasksApi(),
            fetchEmployeesApi(),
          ])
          if (!isMounted) return
          setEmployees(employeesRes.data || [])
          setFormData({
            ...EMPTY_TASK_FORM,
            taskId: generateNextTaskId(tasksRes.data || []),
          })
        }
      } catch (error) {
        if (!isMounted) return
        if (isEditing && error?.status === 404) {
          setNotFound(true)
        } else if (!isEditing) {
          setFormData({
            ...EMPTY_TASK_FORM,
            taskId: 'TSK-201',
          })
          setSubmitError(error?.message || 'Could not reach server.')
        } else {
          setSubmitError(error?.message || 'Failed to load task details.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadInitialData()
    return () => {
      isMounted = false
    }
  }, [isEditing, decodedTaskId])

  const hasAssignedEmployeeInList = Boolean(
    formData.empId && employees.some((emp) => emp.empId === formData.empId),
  )

  const handleFieldChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (submitError) setSubmitError('')
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const validationErrors = validateTaskForm(formData)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setErrors({})
    setSubmitError('')
    setIsSubmitting(true)

    const payload = {
      taskId: formData.taskId.trim(),
      empId: formData.empId.trim(),
      taskName: formData.taskName.trim(),
      taskDesc: formData.taskDesc.trim(),
      dueDate: formData.dueDate,
      status: formData.status,
    }

    try {
      if (isEditing) {
        const changedFields = {}
        const comparableKeys = [
          'taskId',
          'empId',
          'taskName',
          'taskDesc',
          'dueDate',
          'status',
        ]
        for (const key of comparableKeys) {
          if (payload[key] !== (initialData?.[key] ?? '')) {
            changedFields[key] = payload[key]
          }
        }

        if (Object.keys(changedFields).length === 0) {
          navigate('/tasks')
          return
        }

        const allCoreFieldsChanged = [
          'empId',
          'taskName',
          'taskDesc',
          'dueDate',
          'status',
        ].every((key) =>
          Object.prototype.hasOwnProperty.call(changedFields, key),
        )

        if (allCoreFieldsChanged) {
          await replaceTaskApi(decodedTaskId, payload)
        } else {
          await updateTaskApi(decodedTaskId, changedFields)
        }
      } else {
        await createTaskApi(payload)
      }
      refreshWorkspace?.()
      navigate('/tasks')
    } catch (error) {
      if (error?.errors && Object.keys(error.errors).length > 0) {
        setErrors(error.errors)
      } else {
        setSubmitError(error?.message || 'Failed to save task.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#10255d] bg-white p-6 text-center text-xs text-slate-400 shadow-2xs dark:border-blue-700 dark:bg-slate-900">
        Loading task form...
      </div>
    )
  }

  if (isEditing && notFound) {
    return (
      <div className="rounded-2xl border border-[#10255d] bg-white p-6 text-center shadow-2xs dark:border-blue-700 dark:bg-slate-900">
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Task &quot;{decodedTaskId}&quot; not found.
        </p>
        <Link
          to="/tasks"
          className="mt-4 inline-flex items-center rounded-xl bg-[#5b4ef5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4b3ee0]"
        >
          Back to Task Management
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4">
        <Link
          to="/tasks"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#10255d]/60 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-blue-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          ← Back to Task Management
        </Link>
      </div>

      <div className="rounded-2xl border border-[#10255d] bg-white p-5 sm:p-6 shadow-2xs dark:border-blue-700 dark:bg-slate-900">
        <div className="border-b border-[#10255d]/20 pb-4 dark:border-blue-800/60">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {isEditing ? 'Update Task Details' : 'Task Information'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Fill in Task ID, Emp ID, Task Name, Task Desc, Due Date, and Status.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {submitError}
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="task-id"
                className="block text-[11px] font-medium text-slate-700 dark:text-slate-300"
              >
                Task ID
              </label>
              {!isEditing && (
                <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[9px] font-semibold text-[#10255d] dark:bg-blue-950/70 dark:text-blue-300">
                  Auto-generated
                </span>
              )}
            </div>
            <input
              id="task-id"
              name="taskId"
              type="text"
              value={formData.taskId}
              readOnly
              className={`${getInputClassName(Boolean(errors.taskId))} bg-slate-50 cursor-not-allowed font-mono font-semibold dark:bg-slate-800/80`}
            />
            {errors.taskId && (
              <p className="mt-0.5 text-[10px] text-rose-600">
                {errors.taskId}
              </p>
            )}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="task-emp-id"
                className="block text-[11px] font-medium text-slate-700 dark:text-slate-300"
              >
                Emp ID
              </label>
              {employees.length === 0 && (
                <Link
                  to="/employees/add"
                  className="text-[10px] font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                >
                  + Add Employee
                </Link>
              )}
            </div>
            <select
              id="task-emp-id"
              name="empId"
              value={formData.empId}
              onChange={handleFieldChange}
              className={`${getInputClassName(Boolean(errors.empId))} cursor-pointer`}
            >
              <option value="">
                {employees.length === 0
                  ? 'No employees available'
                  : 'Select Emp ID'}
              </option>
              {isEditing && formData.empId && !hasAssignedEmployeeInList && (
                <option value={formData.empId}>
                  {formData.empId} (Removed employee)
                </option>
              )}
              {employees.map((emp) => (
                <option key={emp.empId} value={emp.empId}>
                  {emp.empId} — {emp.name} ({emp.profile})
                </option>
              ))}
            </select>
            {errors.empId && (
              <p className="mt-0.5 text-[10px] text-rose-600">
                {errors.empId}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-name"
              className="mb-1 block text-[11px] font-medium text-slate-700 dark:text-slate-300"
            >
              Task Name
            </label>
            <input
              id="task-name"
              name="taskName"
              type="text"
              value={formData.taskName}
              onChange={handleFieldChange}
              placeholder="e.g. Build REST API for Tasks"
              className={getInputClassName(Boolean(errors.taskName))}
            />
            {errors.taskName && (
              <p className="mt-0.5 text-[10px] text-rose-600">
                {errors.taskName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-desc"
              className="mb-1 block text-[11px] font-medium text-slate-700 dark:text-slate-300"
            >
              Task Desc
            </label>
            <textarea
              id="task-desc"
              name="taskDesc"
              rows={3}
              value={formData.taskDesc}
              onChange={handleFieldChange}
              placeholder="Describe the task objectives and deliverables..."
              className={getInputClassName(Boolean(errors.taskDesc))}
            />
            {errors.taskDesc && (
              <p className="mt-0.5 text-[10px] text-rose-600">
                {errors.taskDesc}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-due-date"
              className="mb-1 block text-[11px] font-medium text-slate-700 dark:text-slate-300"
            >
              Due Date
            </label>
            <input
              id="task-due-date"
              name="dueDate"
              type="date"
              value={formData.dueDate}
              onChange={handleFieldChange}
              className={getInputClassName(Boolean(errors.dueDate))}
            />
            {errors.dueDate && (
              <p className="mt-0.5 text-[10px] text-rose-600">
                {errors.dueDate}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-status"
              className="mb-1 block text-[11px] font-medium text-slate-700 dark:text-slate-300"
            >
              Status
            </label>
            {isEditing ? (
              <select
                id="task-status"
                name="status"
                value={formData.status}
                onChange={handleFieldChange}
                className={`${getInputClassName(Boolean(errors.status))} cursor-pointer`}
              >
                {TASK_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="task-status"
                name="status"
                type="text"
                value="Pending"
                readOnly
                className={`${getInputClassName(Boolean(errors.status))} bg-slate-50 cursor-not-allowed font-medium dark:bg-slate-800/80`}
              />
            )}
            {errors.status && (
              <p className="mt-0.5 text-[10px] text-rose-600">
                {errors.status}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 border-t border-[#10255d]/20 pt-4 dark:border-blue-800/60">
            <Link
              to="/tasks"
              className="w-full sm:w-auto text-center rounded-xl border border-[#10255d]/50 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-blue-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto rounded-xl bg-[#5b4ef5] px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#4b3ee0] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function TaskFormPage() {
  const { taskId: routeTaskId } = useParams()
  const decodedTaskId = routeTaskId ? decodeURIComponent(routeTaskId) : null

  return <TaskFormInner key={decodedTaskId || 'add'} decodedTaskId={decodedTaskId} />
}

export default TaskFormPage
