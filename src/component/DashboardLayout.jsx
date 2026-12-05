import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Header from './Header'
import Sidebar from './Sidebar'

function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [, setWorkspaceVersion] = useState(0)

  useEffect(() => {
    document.documentElement.classList.remove('dark')
  }, [])

  const handleToggleSidebar = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) {
      setSidebarCollapsed((prev) => !prev)
    } else {
      setSidebarOpen((prev) => !prev)
    }
  }

  const refreshWorkspace = () => {
    setWorkspaceVersion((prev) => prev + 1)
  }

  return (
    <div className="min-h-dvh overflow-x-clip bg-[#f5f6fa] text-slate-900 flex dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        isOpen={sidebarOpen}
        isCollapsed={sidebarCollapsed}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onToggleSidebar={handleToggleSidebar} />

        <main className="flex flex-1 flex-col bg-[#f4f6fb] p-4 sm:p-6">
          <Outlet
            context={{
              refreshWorkspace,
            }}
          />
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
