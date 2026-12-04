import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getSession } from '../utils/workspaceStore'
import Header from './Header'
import Sidebar from './Sidebar'

function DashboardLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [, setWorkspaceVersion] = useState(0)

  useEffect(() => {
    document.documentElement.classList.remove('dark')
  }, [])

  const session = getSession()
  const isEmployee = session?.role === 'employee'

  const handleSearchSubmit = (event) => {
    event.preventDefault()
    if (location.pathname.startsWith('/employees/')) {
      navigate('/employees')
      return
    }
    if (location.pathname.startsWith('/tasks/')) {
      navigate('/tasks')
      return
    }
    if (
      location.pathname !== '/dashboard' &&
      location.pathname !== '/employees' &&
      location.pathname !== '/tasks'
    ) {
      navigate(isEmployee ? '/tasks' : '/dashboard')
    }
  }

  const refreshWorkspace = () => {
    setWorkspaceVersion((prev) => prev + 1)
  }

  return (
    <div className="min-h-dvh overflow-x-clip bg-[#f5f6fa] text-slate-900 flex dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNavigate={() => setSearchQuery('')}
      />

      <div className="flex min-w-0 flex-1 flex-col lg:p-2.5 gap-2.5">
        <Header
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={handleSearchSubmit}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        <main className="flex-1 bg-[#fbfbfd] p-3 sm:p-5 lg:p-6 border-t lg:border border-slate-200/80 lg:rounded-2xl shadow-2xs dark:border-slate-800 dark:bg-slate-900/60">
          <Outlet
            context={{
              searchQuery,
              setSearchQuery,
              refreshWorkspace,
            }}
          />
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
