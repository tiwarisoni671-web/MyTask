import { useEffect, useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import PasswordInput from '../component/PasswordInput'
import {
  createEmployeeApi,
  fetchEmployeeByIdApi,
  fetchEmployeesApi,
  replaceEmployeeApi,
  updateEmployeeApi,
} from '../services/api'
import { getInputClassName, isValidEmail } from '../utils/formHelpers'
import { generateNextEmpId } from '../utils/workspaceStore'

const EMPTY_EMP_FORM = {
  empId: '',
  name: '',
  email: '',
  password: '',
  address: '',
  profile: '',
}

function validateEmployeeForm(values, isEditing) {
  const errors = {}
  const trimmedId = values.empId.trim()

  if (!trimmedId) {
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

  if (!values.address.trim()) {
    errors.address = 'Address is required.'
  }

  if (!values.profile.trim()) {
    errors.profile = 'Profile is required.'
  }

  return errors
}

function EmployeeFormInner({ decodedEmpId }) {
  const navigate = useNavigate()
  const { refreshWorkspace } = useOutletContext() ?? {}
  const isEditing = Boolean(decodedEmpId)

  const [formData, setFormData] = useState(EMPTY_EMP_FORM)
  const [initialData, setInitialData] = useState(null)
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
          const response = await fetchEmployeeByIdApi(decodedEmpId)
          if (!isMounted) return
          const emp = response.data
          const loaded = {
            empId: emp.empId,
            name: emp.name,
            email: emp.email,
            password: '',
            address: emp.address,
            profile: emp.profile,
          }
          setInitialData(loaded)
          setFormData(loaded)
        } else {
          const response = await fetchEmployeesApi()
          if (!isMounted) return
          setFormData({
            ...EMPTY_EMP_FORM,
            empId: generateNextEmpId(response.data || []),
          })
        }
      } catch (error) {
        if (!isMounted) return
        if (isEditing && error?.status === 404) {
          setNotFound(true)
        } else if (!isEditing) {
          setFormData({
            ...EMPTY_EMP_FORM,
            empId: 'EMP-101',
          })
          setSubmitError(error?.message || 'Could not reach server.')
        } else {
          setSubmitError(error?.message || 'Failed to load employee details.')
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
  }, [isEditing, decodedEmpId])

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
          if (payload[key] !== (initialData?.[key] ?? '')) {
            changedFields[key] = payload[key]
          }
        }
        if (payload.password) {
          changedFields.password = payload.password
        }

        if (Object.keys(changedFields).length === 0) {
          navigate('/employees')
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

        if (allCoreFieldsChanged) {
          await replaceEmployeeApi(decodedEmpId, payload)
        } else {
          await updateEmployeeApi(decodedEmpId, changedFields)
        }
      } else {
        await createEmployeeApi(payload)
      }
      refreshWorkspace?.()
      navigate('/employees')
    } catch (error) {
      if (error?.errors && Object.keys(error.errors).length > 0) {
        setErrors(error.errors)
      } else {
        setSubmitError(error?.message || 'Failed to save employee.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-[#10255d] bg-white p-6 text-center text-xs text-slate-400 shadow-2xs dark:border-blue-700 dark:bg-slate-900">
        Loading employee form...
      </div>
    )
  }

  if (isEditing && notFound) {
    return (
      <div className="rounded-2xl border border-[#10255d] bg-white p-6 text-center shadow-2xs dark:border-blue-700 dark:bg-slate-900">
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Employee &quot;{decodedEmpId}&quot; not found.
        </p>
        <Link
          to="/employees"
          className="mt-4 inline-flex items-center rounded-xl bg-[#5b4ef5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4b3ee0]"
        >
          Back to Employee Management
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4">
        <Link
          to="/employees"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#10255d]/60 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-blue-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          ← Back to Employee Management
        </Link>
      </div>

      <div className="rounded-2xl border border-[#10255d] bg-white p-5 sm:p-6 shadow-2xs dark:border-blue-700 dark:bg-slate-900">
        <div className="border-b border-[#10255d]/20 pb-4 dark:border-blue-800/60">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {isEditing ? 'Update Employee Details' : 'Employee Information'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Fill in Employee ID, Name, Email, Password, Address, and Profile.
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label
                  htmlFor="emp-id"
                  className="block text-[11px] font-medium text-slate-700 dark:text-slate-300"
                >
                  Employee ID
                </label>
                {!isEditing && (
                  <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[9px] font-semibold text-[#10255d] dark:bg-blue-950/70 dark:text-blue-300">
                    Auto-generated
                  </span>
                )}
              </div>
              <input
                id="emp-id"
                name="empId"
                type="text"
                value={formData.empId}
                readOnly
                className={`${getInputClassName(Boolean(errors.empId))} bg-slate-50 cursor-not-allowed font-mono font-semibold dark:bg-slate-800/80`}
              />
              {errors.empId && (
                <p className="mt-0.5 text-[10px] text-rose-600">
                  {errors.empId}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="emp-name"
                className="mb-1 block text-[11px] font-medium text-slate-700 dark:text-slate-300"
              >
                Name
              </label>
              <input
                id="emp-name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleFieldChange}
                placeholder="e.g. Neha Sharma"
                className={getInputClassName(Boolean(errors.name))}
              />
              {errors.name && (
                <p className="mt-0.5 text-[10px] text-rose-600">
                  {errors.name}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="emp-email"
                className="mb-1 block text-[11px] font-medium text-slate-700 dark:text-slate-300"
              >
                Email
              </label>
              <input
                id="emp-email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleFieldChange}
                placeholder="employee@company.com"
                className={getInputClassName(Boolean(errors.email))}
              />
              {errors.email && (
                <p className="mt-0.5 text-[10px] text-rose-600">
                  {errors.email}
                </p>
              )}
            </div>

            <PasswordInput
              id="emp-password"
              label={isEditing ? 'New Password (optional)' : 'Password'}
              value={formData.password}
              onChange={handleFieldChange}
              placeholder={
                isEditing
                  ? 'Leave blank to keep existing'
                  : 'Minimum 6 characters'
              }
              error={errors.password}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="emp-profile"
                className="mb-1 block text-[11px] font-medium text-slate-700 dark:text-slate-300"
              >
                Profile
              </label>
              <input
                id="emp-profile"
                name="profile"
                type="text"
                value={formData.profile}
                onChange={handleFieldChange}
                placeholder="e.g. Software Developer"
                className={getInputClassName(Boolean(errors.profile))}
              />
              {errors.profile && (
                <p className="mt-0.5 text-[10px] text-rose-600">
                  {errors.profile}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="emp-address"
                className="mb-1 block text-[11px] font-medium text-slate-700 dark:text-slate-300"
              >
                Address
              </label>
              <input
                id="emp-address"
                name="address"
                type="text"
                value={formData.address}
                onChange={handleFieldChange}
                placeholder="City, State"
                className={getInputClassName(Boolean(errors.address))}
              />
              {errors.address && (
                <p className="mt-0.5 text-[10px] text-rose-600">
                  {errors.address}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 border-t border-[#10255d]/20 pt-4 dark:border-blue-800/60">
            <Link
              to="/employees"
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
                  : 'Create Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function EmployeeFormPage() {
  const { empId: routeEmpId } = useParams()
  const decodedEmpId = routeEmpId ? decodeURIComponent(routeEmpId) : null

  return (
    <EmployeeFormInner key={decodedEmpId || 'add'} decodedEmpId={decodedEmpId} />
  )
}

export default EmployeeFormPage
