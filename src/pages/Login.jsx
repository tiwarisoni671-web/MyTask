import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../component/AuthLayout'
import PasswordInput from '../component/PasswordInput'
import { loginApi, resolveAssetUrl } from '../services/api'
import { getInputClassName, isValidEmail } from '../utils/formHelpers'
import { saveRegisteredOrg, saveSession } from '../utils/workspaceStore'

const LOGIN_ROLES = [
  { id: 'organization', label: 'Organization' },
  { id: 'employee', label: 'Employee' },
]

const LOGIN_HIGHLIGHTS = [
  'Organizations access analytics, employee CRUD, and task assignments',
  'Employees view assigned tasks and update progress status',
  'Role-based isolated access per organization workspace',
]

function validateLoginForm(values) {
  const errors = {}

  if (!values.email.trim()) {
    errors.email = 'Email address is required.'
  } else if (!isValidEmail(values.email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!values.password) {
    errors.password = 'Password is required.'
  } else if (values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.'
  }

  return errors
}

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const registeredOrg = location.state?.registeredOrg ?? null

  const [role, setRole] = useState('organization')
  const [formData, setFormData] = useState(() => ({
    email: registeredOrg?.email ?? '',
    password: '',
  }))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleRoleChange = (nextRole) => {
    setRole(nextRole)
    setErrors({})
    setSubmitError('')
    if (nextRole === 'employee' && formData.email === registeredOrg?.email) {
      setFormData({ email: '', password: '' })
    }
  }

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

    const validationErrors = validateLoginForm(formData)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setErrors({})
    setSubmitError('')
    setIsSubmitting(true)

    try {
      const response = await loginApi({
        role,
        email: formData.email.trim(),
        password: formData.password,
      })

      const userData = response.data
      const token = response.token

      if (role === 'organization') {
        const resolvedLogo = resolveAssetUrl(userData.logo)
        saveRegisteredOrg({
          orgId: userData.orgId,
          orgName: userData.orgName,
          contactPersonName: userData.contactPersonName,
          email: userData.email,
          logoPreview: resolvedLogo,
        })
        saveSession({
          role: 'organization',
          id: userData.id,
          orgId: userData.orgId,
          orgName: userData.orgName,
          contactPersonName: userData.contactPersonName,
          email: userData.email,
          logo: resolvedLogo,
          token,
        })
      } else {
        saveSession({
          role: 'employee',
          id: userData.id,
          empId: userData.empId,
          name: userData.name,
          profile: userData.profile,
          address: userData.address,
          email: userData.email,
          token,
        })
      }

      navigate('/dashboard', { replace: true })
    } catch (error) {
      if (error?.errors && Object.keys(error.errors).length > 0) {
        setErrors(error.errors)
      } else {
        setSubmitError(error?.message || 'Invalid email or password.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome Back"
      description="Sign in to your My_task workspace as an Organization Admin or Employee to continue managing tasks."
      highlights={LOGIN_HIGHLIGHTS}
      footerNote="Secure role-based authentication • Organization & Employee Portal"
      formTitle="Sign In"
      formSubtitle="Choose your role and enter your credentials."
    >
      <div
        role="tablist"
        aria-label="Login role"
        className="mb-3 grid grid-cols-2 rounded-xl bg-slate-100 p-1"
      >
        {LOGIN_ROLES.map((item) => {
          const isActive = role === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleRoleChange(item.id)}
              className={`rounded-lg py-1.5 text-[11px] font-medium transition cursor-pointer ${
                isActive
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </div>

      {role === 'organization' && registeredOrg && (
        <div
          role="status"
          className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-900"
        >
          <p className="font-semibold">
            {registeredOrg.orgName} registered successfully!
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-800">
            Org ID: <span className="font-mono">{registeredOrg.orgId}</span> •
            Sign in below to continue.
          </p>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700"
        >
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
        <div>
          <label
            htmlFor="login-email"
            className="mb-1 block text-[11px] font-medium text-slate-700"
          >
            Email Address
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleFieldChange}
            placeholder={
              role === 'organization'
                ? 'admin@company.com'
                : 'employee@company.com'
            }
            className={getInputClassName(Boolean(errors.email))}
          />
          {errors.email && (
            <p className="mt-0.5 text-[10px] text-rose-600">{errors.email}</p>
          )}
        </div>

        <PasswordInput
          id="login-password"
          value={formData.password}
          onChange={handleFieldChange}
          placeholder="Enter your password"
          error={errors.password}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-0.5 w-full rounded-lg bg-blue-600 px-3 py-1.5 sm:py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-60 transition cursor-pointer"
        >
          {isSubmitting
            ? 'Signing In...'
            : `Sign In as ${role === 'organization' ? 'Organization' : 'Employee'}`}
        </button>
      </form>

      <p className="mt-3 text-center text-[11px] text-slate-600">
        New organization?{' '}
        <Link
          to="/register"
          className="font-semibold text-blue-600 hover:text-blue-700"
        >
          Register your organization
        </Link>
      </p>
    </AuthLayout>
  )
}

export default Login
