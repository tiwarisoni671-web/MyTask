import { useEffect, useRef, useState } from 'react'
import {
  FiBriefcase,
  FiCreditCard,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
  FiUser,
  FiUserPlus,
  FiZap,
} from 'react-icons/fi'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  fetchNextOrgIdApi,
  registerOrganizationApi,
  resolveAssetUrl,
} from '../services/api'
import { isValidEmail } from '../utils/formHelpers'
import { saveRegisteredOrg, saveSession } from '../utils/workspaceStore'

const INITIAL_FORM = {
  orgId: '',
  orgName: '',
  contactPersonName: '',
  email: '',
  logo: null,
  password: '',
}

const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024

const ORG_HIGHLIGHTS = [
  'Dedicated dashboard for employees & task analytics',
  'Full CRUD for employee profiles and task assignments',
  'Live task status updates directly from employee logins',
]

function validateRegistrationForm(values) {
  const errors = {}

  if (!values.orgName.trim()) {
    errors.orgName = 'Organization name is required.'
  }

  if (!values.contactPersonName.trim()) {
    errors.contactPersonName = 'Contact person name is required.'
  }

  if (!values.email.trim()) {
    errors.email = 'Email address is required.'
  } else if (!isValidEmail(values.email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!values.logo) {
    errors.logo = 'Organization logo is required.'
  }

  if (!values.password) {
    errors.password = 'Password is required.'
  } else if (values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.'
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
  return `${base} border-slate-200 bg-white focus:border-[#001f5b] focus:ring-blue-500/20`
}

function Register() {
  const navigate = useNavigate()
  const location = useLocation()
  const prefillEmail = location.state?.prefillEmail ?? ''
  const notRegisteredMessage = location.state?.notRegisteredMessage ?? ''

  const [formData, setFormData] = useState(() => ({
    ...INITIAL_FORM,
    email: prefillEmail,
  }))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [logoPreview, setLogoPreview] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const fileInputRef = useRef(null)

  useEffect(() => {
    let isMounted = true

    async function loadNextOrgId() {
      try {
        const response = await fetchNextOrgIdApi()
        if (isMounted && response?.data?.orgId) {
          setFormData((prev) =>
            prev.orgId ? prev : { ...prev, orgId: response.data.orgId },
          )
        }
      } catch {
        if (isMounted) {
          setFormData((prev) =>
            prev.orgId ? prev : { ...prev, orgId: 'ORG-101' },
          )
        }
      }
    }

    loadNextOrgId()
    return () => {
      isMounted = false
    }
  }, [])

  const handleFieldChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (submitError) setSubmitError('')

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const handleLogoChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({
        ...prev,
        logo: 'Please upload a valid image file (PNG, JPG, SVG, WEBP).',
      }))
      return
    }

    if (file.size > MAX_LOGO_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        logo: 'Logo size must be 2 MB or less.',
      }))
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoPreview(reader.result)
      }
    }
    reader.readAsDataURL(file)

    setFormData((prev) => ({ ...prev, logo: file }))
    setErrors((prev) => ({ ...prev, logo: '' }))
  }

  const handleRemoveLogo = () => {
    setFormData((prev) => ({ ...prev, logo: null }))
    setLogoPreview('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const validationErrors = validateRegistrationForm(formData)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setErrors({})
    setSubmitError('')
    setIsSubmitting(true)

    try {
      const response = await registerOrganizationApi({
        orgId: formData.orgId.trim(),
        autoGenerateOrgId: true,
        orgName: formData.orgName.trim(),
        contactPersonName: formData.contactPersonName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        logo: formData.logo,
      })

      const orgData = response.data
      const resolvedLogo = resolveAssetUrl(orgData.logo) || logoPreview

      saveRegisteredOrg({
        orgId: orgData.orgId,
        orgName: orgData.orgName,
        contactPersonName: orgData.contactPersonName,
        email: orgData.email,
        logoPreview: resolvedLogo,
      })

      saveSession({
        role: 'organization',
        id: orgData.id,
        orgId: orgData.orgId,
        orgName: orgData.orgName,
        contactPersonName: orgData.contactPersonName,
        email: orgData.email,
        logo: resolvedLogo,
        token: response.token,
      })

      navigate('/dashboard', { replace: true })
    } catch (error) {
      if (error?.errors && Object.keys(error.errors).length > 0) {
        setErrors(error.errors)
      } else {
        setSubmitError(error?.message || 'Registration failed. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-gradient-to-br from-[#eef4ff] via-[#e2ecff] to-[#c7dcff] flex items-center justify-center px-4 sm:px-6 py-5">
      {/* Decorative Background Glows */}
      <div className="pointer-events-none -top-24 -right-24 absolute h-80 w-80 rounded-full bg-blue-400/25 blur-3xl" />
      <div className="pointer-events-none -bottom-24 -left-24 absolute h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl" />

      {/* Centered Split Registration Card */}
      <div className="relative z-10 w-full max-w-[920px] overflow-hidden rounded-3xl bg-white shadow-[0_10px_28px_-10px_rgba(15,23,42,0.12)] grid grid-cols-1 md:grid-cols-12">
        {/* Left Navy Brand & Corporate Building Panel */}
        <div className="md:col-span-5 bg-gradient-to-b from-[#042466] via-[#011c52] to-[#001238] px-6 py-7 sm:px-7 sm:py-8 text-white flex flex-col items-center justify-between text-center">
          <div className="w-full">
            <img
              src="/org-logo.svg"
              alt="My_task Workspace"
              className="mx-auto h-10 w-10 object-contain"
            />
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-blue-100 ring-1 ring-white/15">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-300" />
              My_task Workspace
            </span>

            <div className="mx-auto my-3 h-0.5 w-10 rounded-full bg-blue-400/70" />

            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white leading-snug">
              Register Your Organization
            </h1>
            <p className="mt-1.5 text-[11px] leading-relaxed text-blue-100/80">
              Create your organization account to onboard employees, assign
              tasks, and track progress in real time from a single dashboard.
            </p>

            <ul className="mt-3.5 space-y-1.5 text-left text-[10px] sm:text-[11px] text-blue-100/85">
              {ORG_HIGHLIGHTS.map((item, index) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-blue-400/20 text-[9px] font-bold text-blue-200 ring-1 ring-blue-300/30">
                    {index + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 w-full">
            <img
              src="/register-building.svg"
              alt="Organization headquarters illustration"
              className="mx-auto h-28 sm:h-32 w-auto max-w-full object-contain select-none"
            />
            <p className="mt-2 text-[10px] text-blue-200/70">
              Organization Admin Portal • Multi-tenant isolated workspace
            </p>
          </div>
        </div>

        {/* Right White Registration Form Panel */}
        <div className="md:col-span-7 bg-white px-5 py-6 sm:px-8 sm:py-7 flex flex-col justify-center">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#001f5b]">
              Organization Registration
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Fill in your organization details to get started.
            </p>
          </div>

          {notRegisteredMessage && !submitError && (
            <div
              role="status"
              className="mt-3.5 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[11px] font-medium text-amber-800"
            >
              {notRegisteredMessage}
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="mt-3.5 rounded-xl bg-rose-50 px-3.5 py-2.5 text-[11px] font-medium text-rose-700"
            >
              {submitError}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-4 space-y-2.5 sm:space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
              {/* Organization ID */}
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor="orgId"
                    className="block text-[11px] font-semibold text-slate-700"
                  >
                    Organization ID
                  </label>
                  <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-1.5 py-0.5 text-[9px] font-semibold text-blue-600">
                    <FiZap className="h-2.5 w-2.5" aria-hidden="true" />
                    Auto-generated
                  </span>
                </div>
                <div className="relative">
                  <FiCreditCard
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#001f5b]"
                    aria-hidden="true"
                  />
                  <input
                    id="orgId"
                    name="orgId"
                    type="text"
                    value={formData.orgId}
                    readOnly
                    placeholder="Generating..."
                    className={getFieldInputClass(Boolean(errors.orgId), true)}
                  />
                </div>
                {errors.orgId && (
                  <p className="mt-0.5 text-[10px] text-rose-600">
                    {errors.orgId}
                  </p>
                )}
              </div>

              {/* Organization Name */}
              <div>
                <label
                  htmlFor="orgName"
                  className="mb-1 block text-[11px] font-semibold text-slate-700"
                >
                  Organization Name
                </label>
                <div className="relative">
                  <FiBriefcase
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#001f5b]"
                    aria-hidden="true"
                  />
                  <input
                    id="orgName"
                    name="orgName"
                    type="text"
                    value={formData.orgName}
                    onChange={handleFieldChange}
                    placeholder="e.g. Acme Tech Pvt Ltd"
                    className={getFieldInputClass(Boolean(errors.orgName))}
                  />
                </div>
                {errors.orgName && (
                  <p className="mt-0.5 text-[10px] text-rose-600">
                    {errors.orgName}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
              {/* Contact Person Name */}
              <div>
                <label
                  htmlFor="contactPersonName"
                  className="mb-1 block text-[11px] font-semibold text-slate-700"
                >
                  Contact Person Name
                </label>
                <div className="relative">
                  <FiUser
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#001f5b]"
                    aria-hidden="true"
                  />
                  <input
                    id="contactPersonName"
                    name="contactPersonName"
                    type="text"
                    value={formData.contactPersonName}
                    onChange={handleFieldChange}
                    placeholder="e.g. Rahul Sharma"
                    className={getFieldInputClass(
                      Boolean(errors.contactPersonName),
                    )}
                  />
                </div>
                {errors.contactPersonName && (
                  <p className="mt-0.5 text-[10px] text-rose-600">
                    {errors.contactPersonName}
                  </p>
                )}
              </div>

              {/* Email Address */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-1 block text-[11px] font-semibold text-slate-700"
                >
                  Email Address
                </label>
                <div className="relative">
                  <FiMail
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#001f5b]"
                    aria-hidden="true"
                  />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleFieldChange}
                    placeholder="admin@company.com"
                    className={getFieldInputClass(Boolean(errors.email))}
                  />
                </div>
                {errors.email && (
                  <p className="mt-0.5 text-[10px] text-rose-600">
                    {errors.email}
                  </p>
                )}
              </div>
            </div>

            {/* Organization Logo */}
            <div>
              <label
                htmlFor="logo"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                Organization Logo
              </label>

              <div
                className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 rounded-xl border border-dashed p-2.5 transition ${
                  errors.logo
                    ? 'border-rose-400 bg-rose-50/40'
                    : 'border-slate-300 bg-[#f8faff] hover:border-[#001f5b]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Organization logo preview"
                      className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#001f5b] shadow-2xs">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        className="h-4 w-4"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5"
                        />
                      </svg>
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium text-slate-700">
                      {formData.logo
                        ? formData.logo.name
                        : 'Upload organization logo'}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {formData.logo
                        ? `${(formData.logo.size / 1024).toFixed(1)} KB`
                        : 'PNG, JPG, SVG or WEBP (max 2 MB)'}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {formData.logo && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-medium text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                  <label
                    htmlFor="logo"
                    className="rounded-lg bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-[#001f5b] hover:bg-blue-100 transition cursor-pointer"
                  >
                    {formData.logo ? 'Change' : 'Choose File'}
                  </label>
                </div>

                <input
                  ref={fileInputRef}
                  id="logo"
                  name="logo"
                  type="file"
                  accept="image/*"
                  onChange={handleLogoChange}
                  className="sr-only"
                />
              </div>

              {errors.logo && (
                <p className="mt-0.5 text-[10px] text-rose-600">
                  {errors.logo}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-[11px] font-semibold text-slate-700"
              >
                Password
              </label>
              <div className="relative">
                <FiLock
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#001f5b]"
                  aria-hidden="true"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={handleFieldChange}
                  placeholder="Minimum 6 characters"
                  className={`${getFieldInputClass(Boolean(errors.password))} pr-9`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-[#001f5b] cursor-pointer"
                >
                  {showPassword ? (
                    <FiEyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <FiEye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-0.5 text-[10px] text-rose-600">
                  {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#001f5b] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#001746] focus:outline-none focus:ring-2 focus:ring-[#001f5b] focus:ring-offset-2 disabled:opacity-60 cursor-pointer"
            >
              <FiUserPlus className="h-4 w-4" aria-hidden="true" />
              <span>
                {isSubmitting
                  ? 'Registering Organization...'
                  : 'Register Organization'}
              </span>
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-600">
            Already registered?{' '}
            <Link
              to="/login"
              className="font-semibold text-blue-600 hover:text-blue-700"
            >
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Register
