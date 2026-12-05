import {
  FiCheckCircle,
  FiGrid,
  FiLogOut,
  FiUsers,
  FiX,
} from 'react-icons/fi'
import { NavLink, useNavigate } from 'react-router-dom'
import { showConfirmAlert } from '../utils/confirmAlert'
import { clearSession, getSession } from '../utils/workspaceStore'

const ORG_SIDEBAR_LINKS = [
  {
    to: '/dashboard',
    label: 'Dashboard',
    Icon: FiGrid,
  },
  {
    to: '/employees',
    label: 'Employee Management',
    Icon: FiUsers,
  },
  {
    to: '/tasks',
    label: 'Task Management',
    Icon: FiCheckCircle,
  },
]

const EMP_SIDEBAR_LINKS = [
  ORG_SIDEBAR_LINKS[0],
  { ...ORG_SIDEBAR_LINKS[2], label: 'My Tasks' },
]

function Sidebar({ isOpen, isCollapsed = false, onClose, onNavigate }) {
  const navigate = useNavigate()
  const session = getSession()

  const isEmployee = session?.role === 'employee'
  const sidebarLinks = isEmployee ? EMP_SIDEBAR_LINKS : ORG_SIDEBAR_LINKS

  const handleLogout = async () => {
    const confirmed = await showConfirmAlert({
      title: 'Log Out?',
      text: 'Are you sure you want to log out of your account?',
      confirmText: 'Yes, Log Out',
      cancelText: 'Cancel',
      icon: 'question',
      variant: 'primary',
    })
    if (!confirmed) return

    clearSession()
    onClose?.()
    navigate('/login', { replace: true })
  }

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px] lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col justify-between bg-[#001f5b] px-4 py-5 text-white shadow-[2px_0_10px_rgba(0,15,50,0.06)] transition-all duration-200 lg:sticky lg:top-0 lg:z-30 lg:h-dvh lg:translate-x-0 ${
          isCollapsed ? 'lg:w-[68px] lg:px-2' : 'lg:w-60'
        } ${isOpen ? 'translate-x-0 shadow-lg' : '-translate-x-full'}`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-4">
            <div
              title={isCollapsed ? 'Elation Softnet' : undefined}
              className={`flex flex-1 min-w-0 items-center gap-3 ${
                isCollapsed ? 'lg:justify-center' : ''
              }`}
            >
              <img
                src="/org-logo.svg"
                alt="Elation Softnet logo"
                className="h-9 w-9 shrink-0 object-contain"
              />
              <div
                aria-hidden="true"
                className={`h-8 w-px shrink-0 bg-white/30 ${
                  isCollapsed ? 'lg:hidden' : ''
                }`}
              />
              <div className={`min-w-0 flex-1 ${isCollapsed ? 'lg:hidden' : ''}`}>
                <p className="truncate text-base font-bold tracking-tight text-white leading-tight">
                  Elation Softnet
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="rounded-xl p-1.5 text-blue-200 hover:bg-white/10 hover:text-white lg:hidden"
            >
              <FiX className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5">
            <p
              className={`px-2 text-[10px] font-semibold uppercase tracking-wider text-blue-200/60 ${
                isCollapsed ? 'lg:hidden' : ''
              }`}
            >
              Main Menu
            </p>
            <nav aria-label="Sidebar Navigation" className="mt-2.5 space-y-1.5">
              {sidebarLinks.map((item) => {
                const NavIcon = item.Icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={isCollapsed ? item.label : undefined}
                    aria-label={item.label}
                    onClick={() => {
                      onClose()
                      onNavigate?.()
                    }}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition ${
                        isCollapsed ? 'lg:justify-center lg:px-0' : ''
                      } ${
                        isActive
                          ? 'bg-white text-[#001f5b] font-semibold shadow-sm'
                          : 'text-blue-100/85 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <NavIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                      {item.label}
                    </span>
                  </NavLink>
                )
              })}
            </nav>
          </div>
        </div>

        <div className="pt-4">
          <button
            type="button"
            title={isCollapsed ? 'Log Out' : undefined}
            aria-label="Log Out"
            onClick={handleLogout}
            className={`flex w-full items-center gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-2.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 hover:text-white cursor-pointer ${
              isCollapsed ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            <FiLogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className={isCollapsed ? 'lg:hidden' : ''}>Log Out</span>
          </button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
