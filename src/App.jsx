import { Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import DashboardLayout from './component/DashboardLayout'
import Dashboard from './pages/Dashboard'
import EmployeeDetailPage from './pages/EmployeeDetailPage'
import EmployeeManagement from './pages/EmployeeManagement'
import Login from './pages/Login'
import Register from './pages/Register'
import TaskManagement from './pages/TaskManagement'
import { getSession } from './utils/workspaceStore'

function ProtectedRoute({ children }) {
  return getSession() ? children : <Navigate to="/login" replace />
}

function OrgOnlyRoute({ children }) {
  const session = getSession()
  if (session?.role === 'employee') {
    return <Navigate to="/dashboard" replace />
  }
  return children
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/register" element={<Register />} />
      <Route path="/login" element={<Login />} />

      {/* Workspace shell with persistent Sidebar, fixed Header, and nested Outlet */}
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/tasks" element={<TaskManagement />} />
        <Route
          path="/tasks/add"
          element={
            <OrgOnlyRoute>
              <TaskManagement />
            </OrgOnlyRoute>
          }
        />
        <Route
          path="/tasks/edit"
          element={
            <OrgOnlyRoute>
              <TaskManagement />
            </OrgOnlyRoute>
          }
        />
        <Route
          path="/tasks/edit/:taskId"
          element={
            <OrgOnlyRoute>
              <TaskManagement />
            </OrgOnlyRoute>
          }
        />
        <Route
          path="/employees"
          element={
            <OrgOnlyRoute>
              <EmployeeManagement />
            </OrgOnlyRoute>
          }
        />
        <Route
          path="/employees/add"
          element={
            <OrgOnlyRoute>
              <EmployeeManagement />
            </OrgOnlyRoute>
          }
        />
        <Route
          path="/employees/edit"
          element={
            <OrgOnlyRoute>
              <EmployeeManagement />
            </OrgOnlyRoute>
          }
        />
        <Route
          path="/employees/view/:empId"
          element={
            <OrgOnlyRoute>
              <EmployeeDetailPage />
            </OrgOnlyRoute>
          }
        />
        <Route
          path="/employees/edit/:empId"
          element={
            <OrgOnlyRoute>
              <EmployeeManagement />
            </OrgOnlyRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App
