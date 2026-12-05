import { useEffect, useRef, useState } from 'react'
import { FiMenu, FiUser } from 'react-icons/fi'
import { getRegisteredOrg, getSession } from '../utils/workspaceStore'

function Header({ onToggleSidebar }) {
  const [profileOpen, setProfileOpen] = useState(false)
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
  const orgId = isEmployee
    ? session?.orgId || ''
    : session?.orgId || registeredOrg?.orgId || ''
  const orgName = isEmployee
    ? session?.orgName || 'Organization Workspace'
    : session?.orgName || registeredOrg?.orgName || 'Organization Workspace'

  const adminName = isEmployee
    ? session?.name || 'Employee'
    : session?.contactPersonName ||
      registeredOrg?.contactPersonName ||
      session?.orgName ||
      registeredOrg?.orgName ||
      'Admin'
  const adminRoleLabel = isEmployee ? empId || 'Employee' : 'Admin'
  const headerSubtitle = isEmployee
    ? [
        empId || 'Employee',
        session?.orgName
          ? `${session.orgName}${orgId ? ` (${orgId})` : ''}`
          : session?.profile || '',
      ]
        .filter(Boolean)
        .join(' • ')
    : orgId
      ? `${orgName} (${orgId})`
      : orgName
  const userEmail = session?.email || registeredOrg?.email || 'admin@company.com'

  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 rounded-none border-b border-slate-200/80 bg-white/95 px-3 sm:px-5 lg:px-6 py-2.5 sm:py-3 shadow-2xs backdrop-blur-md">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
          title="Toggle sidebar"
          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
        >
          <FiMenu className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <p className="truncate text-sm sm:text-base lg:text-lg font-bold tracking-tight text-slate-900 leading-tight">
            {adminName}
          </p>
          <p className="hidden sm:block max-w-[220px] truncate text-[11px] text-slate-400">
            {headerSubtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 md:order-3">
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            aria-expanded={profileOpen}
            title={`${adminName} (${userEmail})`}
            className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-[#f8f9fc] px-2.5 py-1.5 transition hover:border-blue-300 cursor-pointer"
          >
            <div className="relative shrink-0">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#001f5b] to-blue-600 text-white shadow-xs">
                <FiUser className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
            </div>

            <div className="min-w-0 text-left leading-tight">
              <p className="max-w-[70px] sm:max-w-[110px] truncate text-[11px] sm:text-xs font-semibold text-slate-800">
                {adminName}
              </p>
              <p className="text-[9px] sm:text-[10px] font-medium text-slate-400">
                {adminRoleLabel}
              </p>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 z-20 mt-2 w-[min(17rem,calc(100vw-2rem))] rounded-2xl bg-white p-4 shadow-[0_4px_16px_rgba(15,23,42,0.08)]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#001f5b] to-blue-600 text-white shadow-2xs">
                  <FiUser className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900">
                    {adminName}
                  </p>
                  <p className="truncate text-[10px] text-slate-500">
                    {userEmail}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="inline-block rounded-md bg-blue-50 px-1.5 py-0.5 text-[9px] font-semibold text-[#10255d]">
                      {adminRoleLabel}
                    </span>
                    {orgId && (
                      <span className="inline-block rounded-md bg-violet-50 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-violet-700">
                        Org: {orgId}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default Header
