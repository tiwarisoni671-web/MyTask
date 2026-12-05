import { useState } from 'react'
import {
  FiBriefcase,
  FiEye,
  FiEyeOff,
  FiLock,
  FiLogIn,
  FiMail,
  FiUser,
} from 'react-icons/fi'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { loginApi, resolveAssetUrl } from '../services/api'
import { isValidEmail } from '../utils/formHelpers'
import { saveRegisteredOrg, saveSession } from '../utils/workspaceStore'

const REMEMBERED_EMAIL_KEY = 'mytask_remembered_email'

const LOGIN_ROLES = [
  { id: 'organization', label: 'Organization', Icon: FiBriefcase },
  { id: 'employee', label: 'Employee', Icon: FiUser },
]

function getRememberedEmail() {
  try {
    return localStorage.getItem(REMEMBERED_EMAIL_KEY) || ''
  } catch {
    return ''
  }
}

function setRememberedEmail(email) {
  try {
    if (email) {
      localStorage.setItem(REMEMBERED_EMAIL_KEY, email)
    } else {
      localStorage.removeItem(REMEMBERED_EMAIL_KEY)
    }
  } catch {
    // Ignore storage write errors.
  }
}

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

function getFieldInputClass(hasError) {
  const base =
    'w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-xs text-slate-900 placeholder-slate-400 transition focus:outline-none focus:ring-2'
  if (hasError) {
    return `${base} border-rose-400 bg-white focus:border-rose-500 focus:ring-rose-200`
  }
  return `${base} border-slate-200 bg-white focus:border-[#001f5b] focus:ring-blue-500/20`
}

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const registeredOrg = location.state?.registeredOrg ?? null

  const [role, setRole] = useState('organization')
  const [formData, setFormData] = useState(() => {
    const initialEmail = registeredOrg?.email ?? getRememberedEmail()
    return {
      email: initialEmail,
      password: '',
    }
  })
  const [rememberMe, setRememberMe] = useState(() =>
    Boolean(getRememberedEmail()),
  )
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleRoleChange = (nextRole) => {
    setRole(nextRole)
    setErrors({})
    setSubmitError('')
    if (
      nextRole === 'employee' &&
      (formData.email === registeredOrg?.email ||
        formData.email === getRememberedEmail())
    ) {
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

    const normalizedEmail = formData.email.trim()

    try {
      const response = await loginApi({
        role,
        email: normalizedEmail,
        password: formData.password,
      })

      setRememberedEmail(rememberMe ? normalizedEmail : '')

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
        const resolvedOrgLogo = resolveAssetUrl(userData.orgLogo)
        saveSession({
          role: 'employee',
          id: userData.id,
          orgId: userData.orgId,
          orgName: userData.orgName || '',
          orgLogo: resolvedOrgLogo,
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
      if (
        role === 'organization' &&
        (error?.data?.code === 'ORG_NOT_REGISTERED' ||
          error?.data?.registered === false ||
          error?.status === 404)
      ) {
        navigate('/register', {
          replace: true,
          state: {
            prefillEmail: normalizedEmail,
            notRegisteredMessage:
              error?.message ||
              'Organization is not registered. Please register first.',
          },
        })
        return
      }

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
    <div className="relative min-h-dvh overflow-hidden bg-gradient-to-br from-[#eef4ff] via-[#e2ecff] to-[#c7dcff] flex items-center justify-center px-4 sm:px-6 py-6">
      {/* Decorative Background Elements */}
      <div className="pointer-events-none -top-24 -right-24 absolute h-80 w-80 rounded-full bg-blue-400/25 blur-3xl" />
      <div className="pointer-events-none -bottom-24 -left-24 absolute h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl" />

      {/* Centered Split Login Card */}
      <div className="relative z-10 w-full max-w-[840px] overflow-hidden rounded-3xl bg-white shadow-[0_10px_28px_-10px_rgba(15,23,42,0.12)] grid grid-cols-1 md:grid-cols-12">
        {/* Left Navy Brand & Illustration Panel */}
        <div className="md:col-span-5 bg-gradient-to-b from-[#042466] via-[#011c52] to-[#001238] px-6 py-7 sm:px-7 sm:py-8 text-white flex flex-col items-center justify-between text-center">
          <div className="w-full">
            <img
              src="/org-logo.svg"
              alt="Organization Management System"
              className="mx-auto h-11 w-11 object-contain"
            />
            <h2 className="mt-2.5 text-lg sm:text-xl font-bold tracking-tight text-white leading-tight">
              Organization
            </h2>
            <p className="text-xs font-medium text-blue-200/85">
              Management System
            </p>

            <div className="mx-auto my-3.5 h-0.5 w-10 rounded-full bg-blue-400/70" />

            <p className="text-base sm:text-lg font-bold tracking-tight text-white">
              Welcome Back!
            </p>
            <p className="mt-0.5 text-[11px] text-blue-200/80">
              Login to your account
            </p>
          </div>

          <img
            src="/login-illustration.svg"
            alt="Secure workspace login illustration"
            className="mt-5 h-36 sm:h-40 w-auto max-w-full object-contain select-none"
          />
        </div>

        {/* Right White Login Form Panel */}
        <div className="md:col-span-7 bg-white px-6 py-7 sm:px-10 sm:py-10 flex flex-col justify-center">
          <div>
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#001f5b]">
              Login
            </h1>
            <p className="mt-1 text-xs text-slate-500">Access your account</p>
          </div>

          {/* Role Switcher */}
          <div
            role="tablist"
            aria-label="Login role"
            className="mt-5 grid grid-cols-2 rounded-xl bg-[#f3f6ff] p-1"
          >
            {LOGIN_ROLES.map((item) => {
              const RoleIcon = item.Icon
              const isActive = role === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleRoleChange(item.id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] transition cursor-pointer ${
                    isActive
                      ? 'bg-white font-semibold text-[#001f5b] shadow-sm'
                      : 'font-medium text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <RoleIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>

          {role === 'organization' && registeredOrg && (
            <div
              role="status"
              className="mt-4 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900"
            >
              <p className="font-semibold">
                {registeredOrg.orgName} registered successfully!
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-800">
                Org ID: <span className="font-mono">{registeredOrg.orgId}</span>{' '}
                • Sign in below to continue.
              </p>
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-[11px] font-medium text-rose-700"
            >
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
            {/* Email Address */}
            <div>
              <div className="relative">
                <FiMail
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#001f5b]"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  aria-label="Email Address"
                  value={formData.email}
                  onChange={handleFieldChange}
                  placeholder="Email Address"
                  className={getFieldInputClass(Boolean(errors.email))}
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-[11px] text-rose-600">{errors.email}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="relative">
                <FiLock
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#001f5b]"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  aria-label="Password"
                  value={formData.password}
                  onChange={handleFieldChange}
                  placeholder="Password"
                  className={`${getFieldInputClass(Boolean(errors.password))} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-500 hover:text-[#001f5b] cursor-pointer"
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

            {/* Remember Me */}
            <div className="flex items-center">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 select-none cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-[#001f5b] focus:ring-[#001f5b] cursor-pointer"
                />
                <span>Remember Me</span>
              </label>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#001f5b] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#001746] focus:outline-none focus:ring-2 focus:ring-[#001f5b] focus:ring-offset-2 disabled:opacity-60 cursor-pointer"
            >
              <FiLogIn className="h-4 w-4" aria-hidden="true" />
              <span>{isSubmitting ? 'Signing In...' : 'Login'}</span>
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-600">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-blue-600 hover:text-blue-700"
            >
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Login
