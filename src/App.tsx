import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/Shell'
import { authService } from './services/api'
import type { AuthSession, SystemRole } from './types'

const LoginPage = lazy(() => import('./pages/LoginPage'))
const AdminOverview = lazy(() => import('./pages/AdminPages').then(page => ({ default: page.AdminOverview })))
const EmployeesPage = lazy(() => import('./pages/AdminPages').then(page => ({ default: page.EmployeesPage })))
const EmployeeDetailsPage = lazy(() => import('./pages/AdminPages').then(page => ({ default: page.EmployeeDetailsPage })))
const AccessManagementPage = lazy(() => import('./pages/AdminPages').then(page => ({ default: page.AccessManagementPage })))
const AttendancePage = lazy(() => import('./pages/AdminPages').then(page => ({ default: page.AttendancePage })))
const VacationsPage = lazy(() => import('./pages/AdminPages').then(page => ({ default: page.VacationsPage })))
const HolidaysPage = lazy(() => import('./pages/AdminPages').then(page => ({ default: page.HolidaysPage })))
const ReportsPage = lazy(() => import('./pages/AdminPages').then(page => ({ default: page.ReportsPage })))
const DepartmentsPage = lazy(() => import('./pages/OrganizationPages').then(page => ({ default: page.DepartmentsPage })))
const ReviewRequestsPage = lazy(() => import('./pages/OrganizationPages').then(page => ({ default: page.ReviewRequestsPage })))
const ShiftSettingsPage = lazy(() => import('./pages/OrganizationPages').then(page => ({ default: page.ShiftSettingsPage })))
const EmployeeRequestsPage = lazy(() => import('./pages/OrganizationPages').then(page => ({ default: page.EmployeeRequestsPage })))
const EmployeeAttendancePage = lazy(() => import('./pages/EmployeeAttendancePage'))
const LocationManagementPage = lazy(() => import('./pages/LocationManagementPage'))
const EmployeeHome = lazy(() => import('./pages/EmployeePages').then(page => ({ default: page.EmployeeHome })))
const EmployeeHistory = lazy(() => import('./pages/EmployeePages').then(page => ({ default: page.EmployeeHistory })))
const EmployeeStatistics = lazy(() => import('./pages/EmployeePages').then(page => ({ default: page.EmployeeStatistics })))
const EmployeeVacations = lazy(() => import('./pages/EmployeePages').then(page => ({ default: page.EmployeeVacations })))
const EmployeeProfile = lazy(() => import('./pages/EmployeePages').then(page => ({ default: page.EmployeeProfile })))

type Theme = 'light' | 'dark'
type SessionState = { loading: boolean; session: AuthSession | null }

function RequireRole({ state, roles }: { state: SessionState; roles: SystemRole[] }) {
  if (state.loading) return <div className="route-loading" role="status"><span className="loading-ring" />جارٍ التحقق من صلاحية الحساب</div>
  if (!state.session) return <Navigate to="/login" replace />
  if (!roles.includes(state.session.role)) return <Navigate to={state.session.role === 'employee' ? '/employee' : '/admin'} replace />
  return <Outlet />
}

function AdminLayout({ theme, onThemeChange, session }: { theme: Theme; onThemeChange: (theme: Theme) => void; session: AuthSession }) {
  return <AppShell theme={theme} onThemeChange={onThemeChange} role={session.role} userEmail={session.email} />
}
function EmployeeLayout({ theme, onThemeChange, session }: { theme: Theme; onThemeChange: (theme: Theme) => void; session: AuthSession }) {
  return <AppShell theme={theme} onThemeChange={onThemeChange} role={session.role} userEmail={session.email} />
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => window.localStorage.getItem('attendance-theme') === 'dark' ? 'dark' : 'light')
  const [sessionState, setSessionState] = useState<SessionState>({ loading: true, session: null })
  useEffect(() => authService.onSessionChanged(result => setSessionState({ loading: false, session: result.data })), [])
  const updateTheme = (next: Theme) => { setTheme(next); window.localStorage.setItem('attendance-theme', next) }
  return <Suspense fallback={<div className="route-loading" role="status"><span className="loading-ring" />جارٍ تحميل الصفحة</div>}><Routes>
    <Route path="/login" element={sessionState.loading ? <div className="route-loading" role="status"><span className="loading-ring" />جارٍ التحقق من الجلسة</div> : sessionState.session ? <Navigate to={sessionState.session.role === 'employee' ? '/employee' : '/admin'} replace /> : <LoginPage theme={theme} onThemeChange={updateTheme} />} />
    <Route element={<RequireRole state={sessionState} roles={['owner', 'manager', 'moderator']} />}>
    <Route path="/admin" element={sessionState.session ? <AdminLayout theme={theme} onThemeChange={updateTheme} session={sessionState.session} /> : null}>
      <Route index element={<AdminOverview />} />
      <Route path="employees" element={<EmployeesPage />} />
      <Route path="employees/:employeeId" element={<EmployeeDetailsPage />} />
      <Route path="departments" element={<DepartmentsPage />} />
      <Route path="requests" element={<ReviewRequestsPage />} />
      <Route path="attendance" element={<AttendancePage />} />
      <Route path="vacations" element={<VacationsPage />} />
      <Route path="holidays" element={<HolidaysPage />} />
      <Route path="reports" element={<ReportsPage />} />
      <Route path="self-attendance" element={<EmployeeAttendancePage />} />
      <Route element={<RequireRole state={sessionState} roles={['owner', 'manager']} />}>
        <Route path="location" element={<LocationManagementPage />} />
        <Route path="shifts" element={<ShiftSettingsPage />} />
      </Route>
      <Route element={<RequireRole state={sessionState} roles={['owner', 'manager']} />}>
        <Route path="access" element={<AccessManagementPage />} />
      </Route>
    </Route>
    </Route>
    <Route element={<RequireRole state={sessionState} roles={['employee']} />}>
    <Route path="/employee" element={sessionState.session ? <EmployeeLayout theme={theme} onThemeChange={updateTheme} session={sessionState.session} /> : null}>
      <Route index element={<EmployeeHome />} />
      <Route path="history" element={<EmployeeHistory />} />
      <Route path="statistics" element={<EmployeeStatistics />} />
      <Route path="vacations" element={<EmployeeVacations />} />
      <Route path="requests" element={<EmployeeRequestsPage />} />
      <Route path="profile" element={<EmployeeProfile />} />
    </Route>
    </Route>
    <Route path="/" element={<Navigate to="/login" replace />} />
    <Route path="*" element={<Navigate to="/login" replace />} />
  </Routes></Suspense>
}
