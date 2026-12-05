import axios from 'axios'
import { clearSession, getSession } from '../utils/workspaceStore'

const RAW_API_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '')
export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api$/i, '')

export function resolveAssetUrl(assetPath) {
  if (!assetPath) return ''
  if (
    assetPath.startsWith('http://') ||
    assetPath.startsWith('https://') ||
    assetPath.startsWith('data:')
  ) {
    return assetPath
  }
  const normalizedPath = assetPath.startsWith('/') ? assetPath : `/${assetPath}`
  return `${BACKEND_ORIGIN}${normalizedPath}`
}

export class ApiError extends Error {
  constructor(message, { status = 500, errors = {}, data = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
    this.data = data
  }
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
})

apiClient.interceptors.request.use((config) => {
  const token = getSession()?.token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (!error.response) {
      return Promise.reject(
        new ApiError(
          'Unable to connect to the server. Make sure the backend is running.',
          { status: 0 },
        ),
      )
    }

    const { status, data } = error.response
    const requestUrl = error.config?.url || ''
    if (status === 401 && !requestUrl.includes('/auth/')) {
      clearSession()
      if (
        typeof window !== 'undefined' &&
        window.location.pathname !== '/login' &&
        window.location.pathname !== '/register'
      ) {
        window.location.replace('/login')
      }
    }

    return Promise.reject(
      new ApiError(
        data?.message || `Request failed with status ${status}.`,
        {
          status,
          errors: data?.errors || {},
          data: data ?? null,
        },
      ),
    )
  },
)

// ---------------- AUTH APIS ----------------
export function fetchNextOrgIdApi() {
  return apiClient.get('/auth/next-org-id')
}

export function registerOrganizationApi({
  orgId = '',
  autoGenerateOrgId = true,
  orgName,
  contactPersonName,
  email,
  password,
  logo,
}) {
  const formData = new FormData()
  if (orgId) {
    formData.append('orgId', orgId)
  }
  formData.append('autoGenerateOrgId', autoGenerateOrgId ? 'true' : 'false')
  formData.append('orgName', orgName)
  formData.append('contactPersonName', contactPersonName)
  formData.append('email', email)
  formData.append('password', password)
  if (logo) {
    formData.append('logo', logo)
  }

  return apiClient.post('/auth/register', formData)
}

export function loginApi({ role = 'organization', email, password }) {
  return apiClient.post('/auth/login', { role, email, password })
}

export function fetchCurrentUserApi() {
  return apiClient.get('/auth/me')
}

// ---------------- EMPLOYEE APIS ----------------
export function fetchEmployeesApi(search = '') {
  const params = search.trim() ? { search: search.trim() } : undefined
  return apiClient.get('/employees', { params })
}

export function fetchEmployeeByIdApi(empId) {
  return apiClient.get(`/employees/${encodeURIComponent(empId)}`)
}

export function createEmployeeApi(payload) {
  return apiClient.post('/employees', payload)
}

export function replaceEmployeeApi(empId, payload) {
  return apiClient.put(`/employees/${encodeURIComponent(empId)}`, payload)
}

export function updateEmployeeApi(empId, payload) {
  return apiClient.patch(`/employees/${encodeURIComponent(empId)}`, payload)
}

export function deleteEmployeeApi(empId) {
  return apiClient.delete(`/employees/${encodeURIComponent(empId)}`)
}

// ---------------- TASK APIS ----------------
export function fetchTasksApi({ empId = '', status = '', search = '' } = {}) {
  const params = {}
  if (empId.trim()) params.empId = empId.trim()
  if (status.trim() && status !== 'all') params.status = status.trim()
  if (search.trim()) params.search = search.trim()
  return apiClient.get('/tasks', { params })
}

export function fetchTaskByIdApi(taskId) {
  return apiClient.get(`/tasks/${encodeURIComponent(taskId)}`)
}

export function createTaskApi(payload) {
  return apiClient.post('/tasks', payload)
}

export function replaceTaskApi(taskId, payload) {
  return apiClient.put(`/tasks/${encodeURIComponent(taskId)}`, payload)
}

export function updateTaskApi(taskId, payload) {
  return apiClient.patch(`/tasks/${encodeURIComponent(taskId)}`, payload)
}

export function deleteTaskApi(taskId) {
  return apiClient.delete(`/tasks/${encodeURIComponent(taskId)}`)
}

// ---------------- DASHBOARD API ----------------
export function fetchDashboardApi(empId = '') {
  const params = empId.trim() ? { empId: empId.trim() } : undefined
  return apiClient.get('/dashboard', { params })
}
