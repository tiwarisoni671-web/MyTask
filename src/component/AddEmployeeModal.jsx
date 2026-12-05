import { useEffect, useState } from 'react'
import {
  FiBriefcase,
  FiCreditCard,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
  FiMapPin,
  FiSave,
  FiUser,
  FiUsers,
  FiX,
  FiXCircle,
  FiZap,
} from 'react-icons/fi'
import {
  createEmployeeApi,
  replaceEmployeeApi,
  updateEmployeeApi,
} from '../services/api'
import { isValidEmail } from '../utils/formHelpers'
import { generateNextEmpId } from '../utils/workspaceStore'

const EMPTY_EMP_FORM = {
  empId: '',
  name: '',
  email: '',
  password: '',
  profile: '',
  address: '',
}

function validateEmployeeForm(values, isEditing) {
  const errors = {}

  if (!values.empId.trim()) {
    errors.empId = 'Employee ID is required.'
  }
  if (!values.name.trim()) {
    errors.name = 'Name is required.'
  }
  if (!values.email.trim()) {
    errors.email = 'Email is required.'
  } else if (!isValidEmail(values.email)) {
    errors.email = 'Enter a valid email address.'
  }
  if (!isEditing && !values.password) {
    errors.password = 'Password is required.'
  } else if (values.password && values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.'
  }
  if (!values.profile.trim()) {
    errors.profile = 'Profile is required.'
  }
  if (!values.address.trim()) {
    errors.address = 'Address is required.'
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

function AddEmployeeModalInner({
  existingEmployees,
  employeeToEdit,
  onClose,
  onCreated,
  onUpdated,
}) {
  const isEditing = Boolean(employeeToEdit)

  const [formData, setFormData] = useState(() =>
    employeeToEdit
      ? {
          empId: employeeToEdit.empId || '',
          name: employeeToEdit.name || '',
          email: employeeToEdit.email || '',
          password: '',
          profile: employeeToEdit.profile || '',
          address: employeeToEdit.address || '',
        }
      : {
          ...EMPTY_EMP_FORM,
          empId: generateNextEmpId(existingEmployees),
        },
  )
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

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

    const validationErrors = validateEmployeeForm(formData, isEditing)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setErrors({})
    setSubmitError('')
    setIsSubmitting(true)

    const payload = {
      empId: formData.empId.trim(),
      name: formData.name.trim(),
      email: formData.email.trim(),
      address: formData.address.trim(),
      profile: formData.profile.trim(),
      ...(formData.password ? { password: formData.password } : {}),
    }

    try {
      if (isEditing) {
        const changedFields = {}
        const comparableKeys = ['empId', 'name', 'email', 'address', 'profile']
        for (const key of comparableKeys) {
          if (payload[key] !== (employeeToEdit?.[key] ?? '')) {
            changedFields[key] = payload[key]
          }
        }
        if (payload.password) {
          changedFields.password = payload.password
        }

        if (Object.keys(changedFields).length === 0) {
          onClose()
          return
        }

        const allCoreFieldsChanged = [
          'name',
          'email',
          'address',
          'profile',
        ].every((key) =>
          Object.prototype.hasOwnProperty.call(changedFields, key),
        )

        const response = allCoreFieldsChanged
          ? await replaceEmployeeApi(employeeToEdit.empId, payload)
          : await updateEmployeeApi(employeeToEdit.empId, changedFields)

        onUpdated?.(response.data)
        onClose()
      } else {
        const response = await createEmployeeApi(payload)
        onCreated?.(response.data)
        onClose()
      }
    } catch (error) {
      if (error?.errors && Object.keys(error.errors).length > 0) {
        setErrors(error.errors)
      } else {
        setSubmitError(
          error?.message ||
            (isEditing
              ? 'Failed to save employee.'
              : 'Failed to create employee.'),
        )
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
      aria-labelledby="add-employee-modal-title"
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
                <FiUsers className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="add-employee-modal-title"
                  className="text-base sm:text-lg font-bold tracking-tight text-slate-900"
                >
                  {isEditing
                    ? 'Update Employee Details'
                    : 'Employee Information'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Fill in Employee ID, Name, Email, Password, Address, and
                  Profile.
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
              {/* Employee ID */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="modal-emp-id"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                  >
                    <FiCreditCard
                      className="h-3.5 w-3.5 text-blue-600"
                      aria-hidden="true"
                    />
                    <span>
                      Employee ID {!isEditing && <span className="text-rose-500">*</span>}
                    </span>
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
                    id="modal-emp-id"
                    name="empId"
                    type="text"
                    value={formData.empId}
                    readOnly
                    className={getFieldInputClass(Boolean(errors.empId), true)}
                  />
                </div>
                {errors.empId && (
                  <p className="mt-1 text-[11px] text-rose-600">
                    {errors.empId}
                  </p>
                )}
              </div>

              {/* Name */}
              <div>
                <label
                  htmlFor="modal-emp-name"
                  className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                >
                  <FiUser
                    className="h-3.5 w-3.5 text-blue-600"
                    aria-hidden="true"
                  />
                  <span>
                    Name {!isEditing && <span className="text-rose-500">*</span>}
                  </span>
                </label>
                <div className="relative">
                  <FiUser
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="modal-emp-name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleFieldChange}
                    placeholder="e.g. Neha Sharma"
                    className={getFieldInputClass(Boolean(errors.name))}
                  />
                </div>
                {errors.name && (
                  <p className="mt-1 text-[11px] text-rose-600">
                    {errors.name}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Email */}
              <div>
                <label
                  htmlFor="modal-emp-email"
                  className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                >
                  <FiMail
                    className="h-3.5 w-3.5 text-blue-600"
                    aria-hidden="true"
                  />
                  <span>
                    Email {!isEditing && <span className="text-rose-500">*</span>}
                  </span>
                </label>
                <div className="relative">
                  <FiMail
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="modal-emp-email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleFieldChange}
                    placeholder="employee@company.com"
                    className={getFieldInputClass(Boolean(errors.email))}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-[11px] text-rose-600">
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="modal-emp-password"
                  className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                >
                  <FiLock
                    className="h-3.5 w-3.5 text-blue-600"
                    aria-hidden="true"
                  />
                  <span>
                    {isEditing ? 'New Password (optional)' : 'Password'}{' '}
                    {!isEditing && <span className="text-rose-500">*</span>}
                  </span>
                </label>
                <div className="relative">
                  <FiLock
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="modal-emp-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={handleFieldChange}
                    placeholder={
                      isEditing
                        ? 'Leave blank to keep existing'
                        : 'Minimum 6 characters'
                    }
                    className={`${getFieldInputClass(Boolean(errors.password))} pr-9`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? (
                      <FiEyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <FiEye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-[11px] text-rose-600">
                    {errors.password}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Profile */}
              <div>
                <label
                  htmlFor="modal-emp-profile"
                  className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                >
                  <FiBriefcase
                    className="h-3.5 w-3.5 text-blue-600"
                    aria-hidden="true"
                  />
                  <span>
                    Profile {!isEditing && <span className="text-rose-500">*</span>}
                  </span>
                </label>
                <div className="relative">
                  <FiBriefcase
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="modal-emp-profile"
                    name="profile"
                    type="text"
                    value={formData.profile}
                    onChange={handleFieldChange}
                    placeholder="e.g. Software Developer"
                    className={getFieldInputClass(Boolean(errors.profile))}
                  />
                </div>
                {errors.profile && (
                  <p className="mt-1 text-[11px] text-rose-600">
                    {errors.profile}
                  </p>
                )}
              </div>

              {/* Address */}
              <div>
                <label
                  htmlFor="modal-emp-address"
                  className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                >
                  <FiMapPin
                    className="h-3.5 w-3.5 text-blue-600"
                    aria-hidden="true"
                  />
                  <span>
                    Address {!isEditing && <span className="text-rose-500">*</span>}
                  </span>
                </label>
                <div className="relative">
                  <FiMapPin
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="modal-emp-address"
                    name="address"
                    type="text"
                    value={formData.address}
                    onChange={handleFieldChange}
                    placeholder="City, State"
                    className={getFieldInputClass(Boolean(errors.address))}
                  />
                </div>
                {errors.address && (
                  <p className="mt-1 text-[11px] text-rose-600">
                    {errors.address}
                  </p>
                )}
              </div>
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
                  ? isEditing
                    ? 'Saving...'
                    : 'Creating...'
                  : isEditing
                    ? 'Save Changes'
                    : 'Create Employee'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function AddEmployeeModal({
  isOpen,
  existingEmployees,
  employeeToEdit = null,
  onClose,
  onCreated,
  onUpdated,
}) {
  if (!isOpen && !employeeToEdit) return null

  const modalKey = employeeToEdit ? `edit-${employeeToEdit.empId}` : 'add'

  return (
    <AddEmployeeModalInner
      key={modalKey}
      existingEmployees={existingEmployees}
      employeeToEdit={employeeToEdit}
      onClose={onClose}
      onCreated={onCreated}
      onUpdated={onUpdated}
    />
  )
}

export default AddEmployeeModal
