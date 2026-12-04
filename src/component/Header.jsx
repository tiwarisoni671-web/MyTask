import { useEffect, useRef, useState } from 'react'
import { readImageFileAsDataUrl } from '../utils/formHelpers'
import {
  getAdminAvatar,
  getEmployees,
  getRegisteredOrg,
  getSession,
  saveAdminAvatar,
  saveEmployees,
  saveSession,
} from '../utils/workspaceStore'

function Header({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onOpenSidebar,
}) {
  const [profileOpen, setProfileOpen] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [, setAvatarRevision] = useState(0)
  const profileInputRef = useRef(null)
  const profileRef = useRef(null)

  useEffect(() => {
    if (!profileOpen) return

    const handleOutsidePointerDown = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false)
      }
    }

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setProfileOpen(false)
      }
    }

    document.addEventListener('pointerdown', handleOutsidePointerDown)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [profileOpen])

  const session = getSession()
  const registeredOrg = getRegisteredOrg()
  const isEmployee = session?.role === 'employee'
  const empId = session?.empId ?? ''
  const orgLogo = registeredOrg?.logoPreview || ''
  const orgName =
    registeredOrg?.orgName || session?.orgName || 'Organization Workspace'

  const matchedEmployee = isEmployee
    ? getEmployees().find((emp) => emp.empId === empId)
    : null
  const customAvatar = isEmployee
    ? matchedEmployee?.profileImage || session?.profileImage || ''
    : getAdminAvatar()
  const activeProfileImage = customAvatar || orgLogo

  const adminName = isEmployee
    ? session?.name || 'Employee'
    : registeredOrg?.contactPersonName || 'Admin'
  const adminRoleLabel = isEmployee ? empId || 'Employee' : 'Admin'
  const userEmail = session?.email || registeredOrg?.email || 'admin@company.com'

  const updateActiveAvatar = (dataUrl) => {
    if (isEmployee) {
      const updatedEmployees = getEmployees().map((emp) =>
        emp.empId === empId ? { ...emp, profileImage: dataUrl } : emp,
      )
      saveEmployees(updatedEmployees)
      if (session) {
        saveSession({ ...session, profileImage: dataUrl })
      }
    } else {
      saveAdminAvatar(dataUrl)
    }
    setAvatarRevision((prev) => prev + 1)
  }

  const handleHeaderAvatarChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    readImageFileAsDataUrl(file, {
      onSuccess: (dataUrl) => {
        setProfileError('')
        updateActiveAvatar(dataUrl)
      },
      onError: (message) => {
        setProfileError(message)
      },
    })
  }

  const handleRemoveHeaderAvatar = () => {
    setProfileError('')
    updateActiveAvatar('')
    if (profileInputRef.current) {
      profileInputRef.current.value = ''
    }
  }

  return (
    <header className="sticky top-0 lg:top-2.5 z-30 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 border-b lg:border border-slate-200/80 bg-white/95 px-3 sm:px-5 lg:px-6 py-2.5 sm:py-3 shadow-2xs backdrop-blur-md lg:rounded-2xl dark:border-slate-800 dark:bg-slate-900/95">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open menu"
          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 lg:hidden"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
            />
          </svg>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-xs">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M12 2.25 4.5 19.5l7.5-3.75 7.5 3.75L12 2.25Z" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm sm:text-base lg:text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              My_task
            </p>
            <p className="hidden sm:block max-w-[200px] truncate text-[11px] text-slate-400">
              {orgName}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 md:order-3">
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileError('')
              setProfileOpen((prev) => !prev)
            }}
            aria-expanded={profileOpen}
            title={`${adminName} (${userEmail})`}
            className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-[#f8f9fc] px-2 py-1 transition hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-blue-700 cursor-pointer"
          >
            <div className="relative shrink-0">
              {activeProfileImage ? (
                <img
                  src={activeProfileImage}
                  alt={`${adminName} profile`}
                  className="h-7 w-7 rounded-full border border-slate-200 object-cover dark:border-slate-600"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-xs">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M7.5 6a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0ZM3.751 20.105a8.25 8.25 0 0 1 16.498 0 .75.75 0 0 1-.437.695A18.683 18.683 0 0 1 12 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 0 1-.437-.695Z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
              )}
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-800" />
            </div>

            <div className="min-w-0 text-left leading-tight">
              <p className="max-w-[70px] sm:max-w-[110px] truncate text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-100">
                {adminName}
              </p>
              <p className="text-[9px] sm:text-[10px] font-medium text-slate-400">
                {adminRoleLabel}
              </p>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 z-20 mt-2 w-[min(17rem,calc(100vw-2rem))] rounded-2xl border border-[#10255d] bg-white p-3.5 shadow-xl dark:border-blue-700 dark:bg-slate-800">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3 dark:border-slate-700">
                {activeProfileImage ? (
                  <img
                    src={activeProfileImage}
                    alt={`${adminName} profile`}
                    className="h-11 w-11 shrink-0 rounded-full border border-[#10255d]/40 object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 text-white">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="h-5 w-5"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M7.5 6a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0ZM3.751 20.105a8.25 8.25 0 0 1 16.498 0 .75.75 0 0 1-.437.695A18.683 18.683 0 0 1 12 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 0 1-.437-.695Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                    {adminName}
                  </p>
                  <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                    {userEmail}
                  </p>
                  <span className="mt-1 inline-block rounded-md bg-blue-50 px-1.5 py-0.5 text-[9px] font-semibold text-[#10255d] dark:bg-blue-950/70 dark:text-blue-300">
                    {adminRoleLabel}
                  </span>
                </div>
              </div>

              {profileError && (
                <p className="mt-2 text-[10px] text-rose-600">
                  {profileError}
                </p>
              )}

              <div className="mt-3 flex items-center gap-2">
                <label
                  htmlFor="header-profile-image"
                  className="flex-1 rounded-xl bg-[#10255d] py-1.5 text-center text-[11px] font-semibold text-white transition hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer"
                >
                  {customAvatar ? 'Change Image' : 'Add Profile Image'}
                </label>
                {customAvatar && (
                  <button
                    type="button"
                    onClick={handleRemoveHeaderAvatar}
                    className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>

              <input
                ref={profileInputRef}
                id="header-profile-image"
                type="file"
                accept="image/*"
                onChange={handleHeaderAvatarChange}
                className="sr-only"
              />
            </div>
          )}
        </div>
      </div>

      <form
        onSubmit={onSearchSubmit}
        className="order-3 flex w-full md:order-2 md:ml-auto md:w-auto items-center rounded-xl border border-slate-200/90 bg-[#f8f9fc] pl-2.5 pr-1 py-1 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:focus-within:bg-slate-800 dark:focus-within:ring-blue-500/20"
      >
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search employees or tasks..."
          aria-label="Search workspace"
          className="min-w-0 flex-1 md:w-44 lg:w-52 bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder-slate-500"
        />
        <button
          type="submit"
          aria-label="Search"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#10255d] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-3.5 w-3.5"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
            />
          </svg>
          <span>Search</span>
        </button>
      </form>
    </header>
  )
}

export default Header
