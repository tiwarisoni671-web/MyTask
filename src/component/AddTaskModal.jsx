import { useEffect, useState } from 'react'
import {
  FiCalendar,
  FiCheckSquare,
  FiChevronDown,
  FiCreditCard,
  FiFileText,
  FiRefreshCw,
  FiSave,
  FiUser,
  FiX,
  FiXCircle,
  FiZap,
} from 'react-icons/fi'
import { Link } from 'react-router-dom'
import {
  createTaskApi,
  replaceTaskApi,
  updateTaskApi,
} from '../services/api'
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

function getFieldInputClass(hasError, isReadOnly = false) {
  const base =
    'w-full rounded-xl border py-2.5 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 transition focus:outline-none focus:ring-2'
  if (hasError) {
    return `${base} border-rose-400 bg-white focus:border-rose-500 focus:ring-rose-200`
  }
  if (isReadOnly) {
    return `${base} border-blue-400/80 bg-[#f4f7ff] font-mono font-semibold text-slate-800 cursor-not-allowed focus:ring-blue-100`
  }
  return `${base} border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-100`
}

function AddTaskModalInner({
  existingTasks,
  employees,
  taskToEdit,
  onClose,
  onCreated,
  onUpdated,
}) {
  const isEditing = Boolean(taskToEdit)

  const [formData, setFormData] = useState(() =>
    taskToEdit
      ? {
          taskId: taskToEdit.taskId || '',
          empId: taskToEdit.empId || '',
          taskName: taskToEdit.taskName || '',
          taskDesc: taskToEdit.taskDesc || '',
          dueDate: taskToEdit.dueDate || '',
          status: taskToEdit.status || 'pending',
        }
      : {
          ...EMPTY_TASK_FORM,
          taskId: generateNextTaskId(existingTasks),
        },
  )
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose()
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isSubmitting, onClose])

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
          if (payload[key] !== (taskToEdit?.[key] ?? '')) {
            changedFields[key] = payload[key]
          }
        }

        if (Object.keys(changedFields).length === 0) {
          onClose()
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

        const response = allCoreFieldsChanged
          ? await replaceTaskApi(taskToEdit.taskId, payload)
          : await updateTaskApi(taskToEdit.taskId, changedFields)

        onUpdated?.(response.data)
        onClose()
      } else {
        const response = await createTaskApi(payload)
        onCreated?.(response.data)
        onClose()
      }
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-task-modal-title"
      onClick={() => {
        if (!isSubmitting) onClose()
      }}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-[0_10px_28px_-8px_rgba(15,23,42,0.16)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Soft Gradient Header */}
        <div className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-r from-[#f3f6ff] via-[#f8faff] to-[#eef2ff] px-5 sm:px-6 py-4 sm:py-5">
          <div className="pointer-events-none -right-8 -top-10 absolute h-32 w-32 rounded-full bg-indigo-200/35 blur-xl" />

          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-[#5b4ef5] text-white shadow-xs">
                <FiCheckSquare className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="add-task-modal-title"
                  className="text-base sm:text-lg font-bold tracking-tight text-slate-900"
                >
                  {isEditing ? 'Update Task Details' : 'Task Information'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Fill in Task ID, Emp ID, Task Name, Task Desc, Due Date, and
                  Status.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!isSubmitting) onClose()
              }}
              aria-label="Close modal"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-slate-500 shadow-2xs transition hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              <FiX className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="max-h-[72dvh] overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
            {submitError && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                {submitError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Task ID */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="modal-task-id"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                  >
                    <FiCreditCard
                      className="h-3.5 w-3.5 text-blue-600"
                      aria-hidden="true"
                    />
                    <span>Task ID</span>
                  </label>
                  {!isEditing && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-600">
                      <FiZap className="h-3 w-3" aria-hidden="true" />
                      Auto-generated
                    </span>
                  )}
                </div>
                <div className="relative">
                  <FiCreditCard
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="modal-task-id"
                    name="taskId"
                    type="text"
                    value={formData.taskId}
                    readOnly
                    className={getFieldInputClass(Boolean(errors.taskId), true)}
                  />
                </div>
                {errors.taskId && (
                  <p className="mt-1 text-[11px] text-rose-600">
                    {errors.taskId}
                  </p>
                )}
              </div>

              {/* Emp ID */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="modal-task-emp-id"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                  >
                    <FiUser
                      className="h-3.5 w-3.5 text-blue-600"
                      aria-hidden="true"
                    />
                    <span>Emp ID</span>
                  </label>
                  {employees.length === 0 && (
                    <Link
                      to="/employees/add"
                      onClick={onClose}
                      className="text-[10px] font-semibold text-blue-600 hover:text-blue-700"
                    >
                      + Add Employee
                    </Link>
                  )}
                </div>
                <div className="relative">
                  <FiUser
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <select
                    id="modal-task-emp-id"
                    name="empId"
                    value={formData.empId}
                    onChange={handleFieldChange}
                    className={`${getFieldInputClass(Boolean(errors.empId))} appearance-none pr-8 cursor-pointer`}
                  >
                    <option value="">
                      {employees.length === 0
                        ? 'No employees available'
                        : 'Select Emp ID'}
                    </option>
                    {isEditing &&
                      formData.empId &&
                      !hasAssignedEmployeeInList && (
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
                  <FiChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                </div>
                {errors.empId && (
                  <p className="mt-1 text-[11px] text-rose-600">
                    {errors.empId}
                  </p>
                )}
              </div>
            </div>

            {/* Task Name */}
            <div>
              <label
                htmlFor="modal-task-name"
                className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              >
                <FiCheckSquare
                  className="h-3.5 w-3.5 text-blue-600"
                  aria-hidden="true"
                />
                <span>Task Name</span>
              </label>
              <div className="relative">
                <FiCheckSquare
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="modal-task-name"
                  name="taskName"
                  type="text"
                  value={formData.taskName}
                  onChange={handleFieldChange}
                  placeholder="e.g. Build REST API for Tasks"
                  className={getFieldInputClass(Boolean(errors.taskName))}
                />
              </div>
              {errors.taskName && (
                <p className="mt-1 text-[11px] text-rose-600">
                  {errors.taskName}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Due Date */}
              <div>
                <label
                  htmlFor="modal-task-due-date"
                  className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                >
                  <FiCalendar
                    className="h-3.5 w-3.5 text-blue-600"
                    aria-hidden="true"
                  />
                  <span>Due Date</span>
                </label>
                <div className="relative">
                  <FiCalendar
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="modal-task-due-date"
                    name="dueDate"
                    type="date"
                    value={formData.dueDate}
                    onChange={handleFieldChange}
                    className={getFieldInputClass(Boolean(errors.dueDate))}
                  />
                </div>
                {errors.dueDate && (
                  <p className="mt-1 text-[11px] text-rose-600">
                    {errors.dueDate}
                  </p>
                )}
              </div>

              {/* Status */}
              <div>
                <label
                  htmlFor="modal-task-status"
                  className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                >
                  <FiRefreshCw
                    className="h-3.5 w-3.5 text-blue-600"
                    aria-hidden="true"
                  />
                  <span>Status</span>
                </label>
                <div className="relative">
                  <FiRefreshCw
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  {isEditing ? (
                    <>
                      <select
                        id="modal-task-status"
                        name="status"
                        value={formData.status}
                        onChange={handleFieldChange}
                        className={`${getFieldInputClass(Boolean(errors.status))} appearance-none pr-8 cursor-pointer`}
                      >
                        {TASK_STATUS_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      <FiChevronDown
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                    </>
                  ) : (
                    <input
                      id="modal-task-status"
                      name="status"
                      type="text"
                      value="Pending"
                      readOnly
                      className="w-full rounded-xl border border-blue-400/80 bg-[#f4f7ff] py-2.5 pl-9 pr-3 text-xs font-semibold text-slate-800 cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  )}
                </div>
                {errors.status && (
                  <p className="mt-1 text-[11px] text-rose-600">
                    {errors.status}
                  </p>
                )}
              </div>
            </div>

            {/* Task Desc */}
            <div>
              <label
                htmlFor="modal-task-desc"
                className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              >
                <FiFileText
                  className="h-3.5 w-3.5 text-blue-600"
                  aria-hidden="true"
                />
                <span>Task Desc</span>
              </label>
              <div className="relative">
                <FiFileText
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <textarea
                  id="modal-task-desc"
                  name="taskDesc"
                  rows={3}
                  value={formData.taskDesc}
                  onChange={handleFieldChange}
                  placeholder="Describe the task objectives and deliverables..."
                  className={getFieldInputClass(Boolean(errors.taskDesc))}
                />
              </div>
              {errors.taskDesc && (
                <p className="mt-1 text-[11px] text-rose-600">
                  {errors.taskDesc}
                </p>
              )}
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 border-t border-slate-100 bg-white px-5 sm:px-6 py-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
            >
              <FiXCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cancel</span>
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-[#5b4ef5] px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              <FiSave className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isSubmitting
                  ? 'Saving...'
                  : isEditing
                    ? 'Save Changes'
                    : 'Create Task'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function AddTaskModal({
  isOpen,
  existingTasks,
  employees,
  taskToEdit = null,
  onClose,
  onCreated,
  onUpdated,
}) {
  if (!isOpen && !taskToEdit) return null

  const modalKey = taskToEdit ? `edit-${taskToEdit.taskId}` : 'add'

  return (
    <AddTaskModalInner
      key={modalKey}
      existingTasks={existingTasks}
      employees={employees}
      taskToEdit={taskToEdit}
      onClose={onClose}
      onCreated={onCreated}
      onUpdated={onUpdated}
    />
  )
}

export default AddTaskModal
