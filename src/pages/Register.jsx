import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../component/AuthLayout'
import PasswordInput from '../component/PasswordInput'
import { registerOrganizationApi, resolveAssetUrl } from '../services/api'
import { getInputClassName, isValidEmail } from '../utils/formHelpers'
import { saveRegisteredOrg } from '../utils/workspaceStore'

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

  if (!values.orgId.trim()) {
    errors.orgId = 'Organization ID is required.'
  } else if (!/^[a-zA-Z0-9_-]{3,30}$/.test(values.orgId.trim())) {
    errors.orgId = 'Use 3-30 characters (letters, numbers, - or _).'
  }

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

function Register() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [logoPreview, setLogoPreview] = useState('')
  const fileInputRef = useRef(null)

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
        orgName: formData.orgName.trim(),
        contactPersonName: formData.contactPersonName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        logo: formData.logo,
      })

      const orgData = response.data
      saveRegisteredOrg({
        orgId: orgData.orgId,
        orgName: orgData.orgName,
        contactPersonName: orgData.contactPersonName,
        email: orgData.email,
        logoPreview: resolveAssetUrl(orgData.logo) || logoPreview,
      })

      navigate('/login', {
        state: {
          registeredOrg: {
            orgId: orgData.orgId,
            orgName: orgData.orgName,
            email: orgData.email,
          },
        },
      })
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
    <AuthLayout
      title="Register Your Organization"
      description="Create your organization account to onboard employees, assign tasks, and track progress in real time from a single dashboard."
      highlights={ORG_HIGHLIGHTS}
      footerNote="Organization Admin Portal • Multi-tenant isolated workspace"
      formTitle="Organization Registration"
      formSubtitle="Fill in your organization details to get started."
      headerAction={
        <Link
          to="/login"
          className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
        >
          Skip →
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-2.5 sm:space-y-3">
        {submitError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700"
          >
            {submitError}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
          <div>
            <label
              htmlFor="orgId"
              className="mb-1 block text-[11px] font-medium text-slate-700"
            >
              Organization ID
            </label>
            <input
              id="orgId"
              name="orgId"
              type="text"
              value={formData.orgId}
              onChange={handleFieldChange}
              placeholder="e.g. ORG-101"
              className={getInputClassName(Boolean(errors.orgId))}
            />
            {errors.orgId && (
              <p className="mt-0.5 text-[10px] text-rose-600">{errors.orgId}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="orgName"
              className="mb-1 block text-[11px] font-medium text-slate-700"
            >
              Organization Name
            </label>
            <input
              id="orgName"
              name="orgName"
              type="text"
              value={formData.orgName}
              onChange={handleFieldChange}
              placeholder="e.g. Acme Tech Pvt Ltd"
              className={getInputClassName(Boolean(errors.orgName))}
            />
            {errors.orgName && (
              <p className="mt-0.5 text-[10px] text-rose-600">{errors.orgName}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
          <div>
            <label
              htmlFor="contactPersonName"
              className="mb-1 block text-[11px] font-medium text-slate-700"
            >
              Contact Person Name
            </label>
            <input
              id="contactPersonName"
              name="contactPersonName"
              type="text"
              value={formData.contactPersonName}
              onChange={handleFieldChange}
              placeholder="e.g. Rahul Sharma"
              className={getInputClassName(Boolean(errors.contactPersonName))}
            />
            {errors.contactPersonName && (
              <p className="mt-0.5 text-[10px] text-rose-600">
                {errors.contactPersonName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-[11px] font-medium text-slate-700"
            >
              Email Address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleFieldChange}
              placeholder="admin@company.com"
              className={getInputClassName(Boolean(errors.email))}
            />
            {errors.email && (
              <p className="mt-0.5 text-[10px] text-rose-600">{errors.email}</p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="logo"
            className="mb-1 block text-[11px] font-medium text-slate-700"
          >
            Organization Logo
          </label>

          <div
            className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 rounded-xl border border-dashed p-2.5 transition ${
              errors.logo
                ? 'border-rose-400 bg-rose-50/40'
                : 'border-[#10255d] bg-slate-50/70 hover:border-blue-700 dark:border-blue-700 dark:bg-slate-800/50'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt="Organization logo preview"
                  className="h-9 w-9 shrink-0 rounded-lg border border-[#10255d]/40 bg-white object-cover"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#10255d]/40 bg-white text-slate-400">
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
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[10px] font-medium text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  Remove
                </button>
              )}
              <label
                htmlFor="logo"
                className="rounded-lg bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-700 hover:bg-blue-100 transition cursor-pointer"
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
            <p className="mt-0.5 text-[10px] text-rose-600">{errors.logo}</p>
          )}
        </div>

        <PasswordInput
          value={formData.password}
          onChange={handleFieldChange}
          error={errors.password}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 w-full rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-60 transition cursor-pointer"
        >
          {isSubmitting ? 'Registering Organization...' : 'Register Organization'}
        </button>
      </form>

      <p className="mt-3.5 text-center text-[11px] text-slate-600">
        Already registered?{' '}
        <Link
          to="/login"
          className="font-semibold text-blue-600 hover:text-blue-700"
        >
          Sign in here
        </Link>
      </p>
    </AuthLayout>
  )
}

export default Register
