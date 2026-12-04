const STORAGE_KEYS = {
  registeredOrg: 'mytask_registered_org',
  registeredOrgs: 'mytask_registered_orgs',
  session: 'mytask_session',
  employees: 'mytask_employees',
  tasks: 'mytask_tasks',
  theme: 'mytask_theme',
  adminAvatar: 'mytask_admin_avatar',
}

const DEFAULT_DEMO_ORG = {
  orgId: 'ORG-101',
  orgName: 'My_task Workspace',
  contactPersonName: 'Admin',
  email: 'admin@company.com',
  password: 'password123',
  logoPreview: '',
}

export const TASK_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
]

const STATUS_META_MAP = {
  pending: {
    label: 'Pending',
    pillClass:
      'bg-rose-50 text-rose-600 ring-1 ring-rose-200/80 dark:bg-rose-950/60 dark:text-rose-400 dark:ring-rose-800/60',
    dotClass: 'bg-rose-500',
  },
  'in-progress': {
    label: 'In Progress',
    pillClass:
      'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80 dark:bg-amber-950/60 dark:text-amber-400 dark:ring-amber-800/60',
    dotClass: 'bg-amber-500',
  },
  completed: {
    label: 'Completed',
    pillClass:
      'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-400 dark:ring-emerald-800/60',
    dotClass: 'bg-emerald-500',
  },
}

const DEFAULT_EMPLOYEES = [
  {
    empId: 'EMP-101',
    name: 'Aarav Verma',
    email: 'aarav.verma@company.com',
    password: 'password123',
    address: 'Sector 62, Noida',
    profile: 'Frontend Developer',
  },
  {
    empId: 'EMP-102',
    name: 'Priya Nair',
    email: 'priya.nair@company.com',
    password: 'password123',
    address: 'Indiranagar, Bengaluru',
    profile: 'Backend Engineer',
  },
  {
    empId: 'EMP-103',
    name: 'Rohan Kulkarni',
    email: 'rohan.k@company.com',
    password: 'password123',
    address: 'Baner, Pune',
    profile: 'UI/UX Designer',
  },
  {
    empId: 'EMP-104',
    name: 'Sneha Gupta',
    email: 'sneha.gupta@company.com',
    password: 'password123',
    address: 'Salt Lake, Kolkata',
    profile: 'QA Engineer',
  },
  {
    empId: 'EMP-105',
    name: 'Vikram Singh',
    email: 'vikram.singh@company.com',
    password: 'password123',
    address: 'Malviya Nagar, Jaipur',
    profile: 'Project Coordinator',
  },
]

const DEFAULT_TASKS = [
  {
    taskId: 'TSK-201',
    empId: 'EMP-101',
    taskName: 'Auth & Registration Flow',
    taskDesc: 'Implement organization onboarding UI with logo validation.',
    dueDate: '2026-12-10',
    status: 'completed',
  },
  {
    taskId: 'TSK-202',
    empId: 'EMP-102',
    taskName: 'Employee REST API Setup',
    taskDesc: 'Build CRUD endpoints and JWT auth middleware.',
    dueDate: '2026-12-12',
    status: 'in-progress',
  },
  {
    taskId: 'TSK-203',
    empId: 'EMP-103',
    taskName: 'Dashboard Wireframe Polish',
    taskDesc: 'Refine responsive spacing across mobile and tablet.',
    dueDate: '2026-12-11',
    status: 'completed',
  },
  {
    taskId: 'TSK-204',
    empId: 'EMP-104',
    taskName: 'Validation Test Cases',
    taskDesc: 'Verify edge cases for employee and task forms.',
    dueDate: '2026-12-15',
    status: 'pending',
  },
  {
    taskId: 'TSK-205',
    empId: 'EMP-105',
    taskName: 'Client Onboarding Checklist',
    taskDesc: 'Prepare workspace setup guide for new org admins.',
    dueDate: '2026-12-14',
    status: 'in-progress',
  },
  {
    taskId: 'TSK-206',
    empId: 'EMP-101',
    taskName: 'Role Access Integration',
    taskDesc: 'Connect employee login task status updates.',
    dueDate: '2026-12-18',
    status: 'pending',
  },
]

function safeReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function safeWriteJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

/** Return badge styling metadata for a task status. */
export function getStatusBadgeMeta(status) {
  return STATUS_META_MAP[status] ?? STATUS_META_MAP.pending
}

/** Persist registered organization metadata for session/dashboard display. */
export function saveRegisteredOrg(org) {
  const payload = {
    orgId: org.orgId,
    orgName: org.orgName,
    contactPersonName: org.contactPersonName,
    email: org.email,
    password: org.password || '',
    logoPreview: org.logoPreview || '',
  }

  if (!safeWriteJson(STORAGE_KEYS.registeredOrg, payload)) {
    safeWriteJson(STORAGE_KEYS.registeredOrg, { ...payload, logoPreview: '' })
  }

  const existingList = getRegisteredOrgs()
  const normalizedEmail = payload.email.trim().toLowerCase()
  const nextList = [
    payload,
    ...existingList.filter(
      (item) => item.email?.trim().toLowerCase() !== normalizedEmail,
    ),
  ]
  if (!safeWriteJson(STORAGE_KEYS.registeredOrgs, nextList)) {
    safeWriteJson(
      STORAGE_KEYS.registeredOrgs,
      nextList.map((item) => ({ ...item, logoPreview: '' })),
    )
  }
}

export function getRegisteredOrgs() {
  const stored = safeReadJson(STORAGE_KEYS.registeredOrgs, null)
  return Array.isArray(stored) ? stored : []
}

export function getRegisteredOrg() {
  return safeReadJson(STORAGE_KEYS.registeredOrg, null)
}

export function saveSession(session) {
  safeWriteJson(STORAGE_KEYS.session, session)
}

export function getSession() {
  return safeReadJson(STORAGE_KEYS.session, null)
}

export function clearSession() {
  try {
    localStorage.removeItem(STORAGE_KEYS.session)
  } catch {
    // Ignore storage removal errors.
  }
}

export function getEmployees() {
  const stored = safeReadJson(STORAGE_KEYS.employees, null)
  if (Array.isArray(stored)) return stored
  safeWriteJson(STORAGE_KEYS.employees, DEFAULT_EMPLOYEES)
  return DEFAULT_EMPLOYEES
}

export function saveEmployees(employees) {
  safeWriteJson(STORAGE_KEYS.employees, employees)
}

/** Find a stored employee record matching the given email address. */
export function findEmployeeByEmail(email) {
  const normalized = (email || '').trim().toLowerCase()
  if (!normalized) return null
  return (
    getEmployees().find(
      (emp) => emp.email.trim().toLowerCase() === normalized,
    ) ?? null
  )
}

/** Generate the next sequential employee ID (e.g. EMP-106). */
export function generateNextEmpId(employees = getEmployees()) {
  let maxNum = 100
  for (const emp of employees) {
    const match = /^EMP-(\d+)$/i.exec(emp.empId?.trim() || '')
    if (match) {
      const num = Number.parseInt(match[1], 10)
      if (num > maxNum) maxNum = num
    }
  }
  return `EMP-${maxNum + 1}`
}

export function getTasks() {
  const stored = safeReadJson(STORAGE_KEYS.tasks, null)
  if (Array.isArray(stored)) return stored
  safeWriteJson(STORAGE_KEYS.tasks, DEFAULT_TASKS)
  return DEFAULT_TASKS
}

export function saveTasks(tasks) {
  safeWriteJson(STORAGE_KEYS.tasks, tasks)
}

/** Generate the next sequential task ID (e.g. TSK-207). */
export function generateNextTaskId(tasks = getTasks()) {
  let maxNum = 200
  for (const task of tasks) {
    const match = /^TSK-(\d+)$/i.exec(task.taskId?.trim() || '')
    if (match) {
      const num = Number.parseInt(match[1], 10)
      if (num > maxNum) maxNum = num
    }
  }
  return `TSK-${maxNum + 1}`
}

export function getStoredTheme() {
  try {
    return localStorage.getItem(STORAGE_KEYS.theme) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function saveStoredTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEYS.theme, theme)
  } catch {
    // Ignore storage write errors.
  }
}

export function getAdminAvatar() {
  try {
    return localStorage.getItem(STORAGE_KEYS.adminAvatar) || ''
  } catch {
    return ''
  }
}

export function saveAdminAvatar(dataUrl) {
  try {
    if (dataUrl) {
      localStorage.setItem(STORAGE_KEYS.adminAvatar, dataUrl)
    } else {
      localStorage.removeItem(STORAGE_KEYS.adminAvatar)
    }
    return true
  } catch {
    return false
  }
}

/** Authenticate an organization or employee user by matching email and password. */
export function authenticateUser({ role, email, password }) {
  const normalizedEmail = email.trim().toLowerCase()
  const registeredOrg = getRegisteredOrg()

  if (role === 'employee') {
    const matched = findEmployeeByEmail(normalizedEmail)

    if (!matched) {
      return {
        ok: false,
        field: 'email',
        error:
          'No employee found with this email. Use an employee email from Employee Management or demo: aarav.verma@company.com.',
      }
    }

    const expectedPassword = matched.password || 'password123'
    if (expectedPassword !== password) {
      return {
        ok: false,
        field: 'password',
        error: 'Incorrect password. Please enter the matching employee password.',
      }
    }

    return {
      ok: true,
      session: {
        role: 'employee',
        empId: matched.empId,
        name: matched.name,
        profile: matched.profile,
        profileImage: matched.profileImage || '',
        email: matched.email,
        orgId: registeredOrg?.orgId || DEFAULT_DEMO_ORG.orgId,
        orgName: registeredOrg?.orgName || DEFAULT_DEMO_ORG.orgName,
      },
    }
  }

  const orgPool = [...getRegisteredOrgs()]
  if (registeredOrg) orgPool.push(registeredOrg)
  orgPool.push(DEFAULT_DEMO_ORG)

  const matchedOrg = orgPool.find(
    (org) => org.email?.trim().toLowerCase() === normalizedEmail,
  )

  if (!matchedOrg) {
    return {
      ok: false,
      field: 'email',
      error:
        'Organization email not found. Register first or use demo: admin@company.com.',
    }
  }

  const expectedOrgPassword = matchedOrg.password || 'password123'
  if (expectedOrgPassword !== password) {
    return {
      ok: false,
      field: 'password',
      error: 'Incorrect password. Please enter the matching organization password.',
    }
  }

  if (!safeWriteJson(STORAGE_KEYS.registeredOrg, matchedOrg)) {
    safeWriteJson(STORAGE_KEYS.registeredOrg, { ...matchedOrg, logoPreview: '' })
  }

  return {
    ok: true,
    session: {
      role: 'organization',
      email: matchedOrg.email,
      orgId: matchedOrg.orgId,
      orgName: matchedOrg.orgName,
    },
  }
}

/** Calculate summary counters and completion rate for the dashboard. */
export function computeDashboardMetrics(employees, tasks) {
  let pendingTasks = 0
  let inProgressTasks = 0
  let completedTasks = 0

  for (const task of tasks) {
    if (task.status === 'pending') pendingTasks += 1
    else if (task.status === 'in-progress') inProgressTasks += 1
    else if (task.status === 'completed') completedTasks += 1
  }

  const totalEmployees = employees.length
  const totalTasks = tasks.length
  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  return {
    totalEmployees,
    totalTasks,
    pendingTasks,
    inProgressTasks,
    completedTasks,
    completionRate,
  }
}
