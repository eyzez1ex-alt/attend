import {
  browserLocalPersistence,
  browserSessionPersistence,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { MODERATOR_OWNER_EMAIL } from '../constants/access'
import { getEligibleWorkingDates, isCompletedAttendanceDay } from '../utils/attendance'
import { firebaseAuth, firebaseConfigured, firebaseFirestore } from './firebase'
import { runMutation, runQuery } from './firestore'
import type {
  Attendance,
  AttendanceStatus,
  AttendanceStatistics,
  AuditEntry,
  Department,
  Device,
  EmployeeRequest,
  AuthSession,
  Employee,
  GeofenceVerification,
  OfficialHoliday,
  SystemRole,
  Vacation,
  WorkLocation,
  WorkShift,
} from '../types'

export interface ApiError { message: string; code?: string }
export interface ApiResult<T> { data: T | null; error: ApiError | null }

function firebaseError(error: unknown): ApiError {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : 'FIREBASE_ERROR'
  const messages: Record<string, string> = {
    'auth/invalid-credential': 'بيانات تسجيل الدخول غير صحيحة.',
    'auth/user-not-found': 'بيانات تسجيل الدخول غير صحيحة.',
    'auth/wrong-password': 'بيانات تسجيل الدخول غير صحيحة.',
    'auth/too-many-requests': 'تم إيقاف المحاولة مؤقتاً. حاول لاحقاً.',
    'auth/network-request-failed': 'تعذر الاتصال بخدمة المصادقة. تحقق من اتصال الإنترنت.',
    'auth/operation-not-allowed': 'فعّل تسجيل الدخول بالبريد الإلكتروني وكلمة المرور في إعدادات المصادقة.',
    'auth/unauthorized-domain': 'أضف نطاق التطبيق إلى النطاقات المصرح بها في إعدادات المصادقة.',
  }
  return { code, message: messages[code] ?? 'تعذر إكمال تسجيل الدخول. تحقق من بيانات الحساب وإعدادات الخدمة.' }
}

async function sessionForUser(user: User, employeeCode = ''): Promise<ApiResult<AuthSession>> {
  const email = user.email?.trim().toLocaleLowerCase() ?? ''
  if (email === MODERATOR_OWNER_EMAIL) return { data: { userId: user.uid, email, role: 'owner' }, error: null }
  if (!firebaseFirestore) return { data: null, error: { code: 'SERVICE_NOT_CONFIGURED', message: 'إعداد خدمة البيانات غير مكتمل.' } }
  const manager = await getDoc(doc(firebaseFirestore, 'managers', user.uid))
  if (manager.exists() && manager.data().status === 'ACTIVE' && manager.data().email?.toLocaleLowerCase() === email) {
    await linkEmployeeProfileForPrivilegedUser(user, email, employeeCode)
    return { data: { userId: user.uid, email, role: 'manager' }, error: null }
  }
  const moderator = await getDoc(doc(firebaseFirestore, 'moderators', user.uid))
  if (moderator.exists() && moderator.data().status === 'ACTIVE' && moderator.data().email?.toLocaleLowerCase() === email) {
    await linkEmployeeProfileForPrivilegedUser(user, email, employeeCode)
    return { data: { userId: user.uid, email, role: 'moderator' }, error: null }
  }
  const employeeAccount = await getDoc(doc(firebaseFirestore, 'employeeAccounts', user.uid))
  if (employeeAccount.exists() && employeeAccount.data().isActive === true && employeeAccount.data().email?.toLocaleLowerCase() === email) {
    return { data: { userId: user.uid, email, role: 'employee' }, error: null }
  }
  // First login: an administrator may create the employee profile before the
  // employee creates their own Auth account. The employee's email and 5-digit
  // code bind that Auth UID to the pre-created profile.
  if (/^\d{5}$/.test(employeeCode) && email) {
    const profile = await getDoc(doc(firebaseFirestore, 'employees', employeeCode.trim()))
    const data = profile.data()
    if (profile.exists() && data?.isActive === true && data?.email?.toLocaleLowerCase() === email
      && (!data?.firebaseUid || data.firebaseUid === user.uid)) {
      await setDoc(profile.ref, { firebaseUid: user.uid, updatedAt: new Date().toISOString() }, { merge: true })
      await setDoc(doc(firebaseFirestore, 'employeeAccounts', user.uid), {
        employeeCode: employeeCode.trim(), email, isActive: true, updatedAt: new Date().toISOString(),
      })
      return { data: { userId: user.uid, email, role: 'employee' }, error: null }
    }
  }
  return { data: null, error: { code: 'ROLE_NOT_CONFIGURED', message: 'الحساب موجود، لكن لم يُربط بملف موظف نشط أو صلاحية مشرف.' } }
}

async function linkEmployeeProfileForPrivilegedUser(user: User, email: string, employeeCode: string) {
  const code = employeeCode.trim()
  if (!firebaseFirestore || !/^\d{5}$/.test(code)) return
  const profile = await getDoc(doc(firebaseFirestore, 'employees', code))
  const data = profile.data()
  if (!profile.exists() || data?.isActive !== true || data?.email?.toLocaleLowerCase() !== email
    || (data?.firebaseUid && data.firebaseUid !== user.uid)) return
  await setDoc(profile.ref, { firebaseUid: user.uid, updatedAt: new Date().toISOString() }, { merge: true })
  await setDoc(doc(firebaseFirestore, 'employeeAccounts', user.uid), {
    employeeCode: code, email, isActive: true, updatedAt: new Date().toISOString(),
  })
}

export const authService = {
  login: async (credentials: { email: string; accessCode: string; password: string; remember?: boolean }): Promise<ApiResult<AuthSession>> => {
    if (!firebaseConfigured || !firebaseAuth) return { data: null, error: { code: 'SERVICE_NOT_CONFIGURED', message: 'إعداد خدمة البيانات غير مكتمل. راجع إعدادات المشروع ثم أعد تشغيل التطبيق.' } }
    try {
      await setPersistence(firebaseAuth, credentials.remember ? browserLocalPersistence : browserSessionPersistence)
      const result = await signInWithEmailAndPassword(firebaseAuth, credentials.email.trim(), credentials.password)
      const session = await sessionForUser(result.user, credentials.accessCode.trim())
      if (session.data?.role === 'employee') {
        if (!/^\d{5}$/.test(credentials.accessCode.trim())) {
          await signOut(firebaseAuth)
          return { data: null, error: { code: 'EMPLOYEE_CODE_FORMAT', message: 'رمز الموظف يجب أن يتكون من خمسة أرقام.' } }
        }
        const employeeAccount = firebaseFirestore ? await getDoc(doc(firebaseFirestore, 'employeeAccounts', result.user.uid)) : null
        const employee = employeeAccount?.data()
        const registeredCode = String(employee?.employeeCode ?? '').trim()
        if (!employee || employee.isActive !== true || employee.email?.toLocaleLowerCase() !== result.user.email?.toLocaleLowerCase() || registeredCode !== credentials.accessCode.trim()) {
          await signOut(firebaseAuth)
          return { data: null, error: { code: 'EMPLOYEE_CODE_MISMATCH', message: 'رقم الموظف أو رمز الدخول غير مطابق للحساب.' } }
        }
      }
      if (!session.data) await signOut(firebaseAuth)
      return session
    } catch (error) { return { data: null, error: firebaseError(error) } }
  },
  getCurrentUser: async (): Promise<ApiResult<AuthSession>> => {
    if (!firebaseConfigured || !firebaseAuth) return { data: null, error: { code: 'SERVICE_NOT_CONFIGURED', message: 'إعداد خدمة البيانات غير مكتمل.' } }
    if (!firebaseAuth.currentUser) return { data: null, error: null }
    try { return await sessionForUser(firebaseAuth.currentUser) } catch (error) { return { data: null, error: firebaseError(error) } }
  },
  onSessionChanged: (callback: (result: ApiResult<AuthSession>) => void) => {
    if (!firebaseAuth) { callback({ data: null, error: null }); return () => undefined }
    return onAuthStateChanged(firebaseAuth, async user => {
      if (!user) { callback({ data: null, error: null }); return }
      try { callback(await sessionForUser(user)) } catch (error) { callback({ data: null, error: firebaseError(error) }) }
    })
  },
  sendPasswordReset: async (email: string): Promise<ApiResult<void>> => {
    if (!firebaseAuth) return { data: null, error: { code: 'SERVICE_NOT_CONFIGURED', message: 'إعداد خدمة البيانات غير مكتمل.' } }
    try { await sendPasswordResetEmail(firebaseAuth, email.trim()); return { data: undefined, error: null } }
    catch (error) { return { data: null, error: firebaseError(error) } }
  },
  logout: async (): Promise<ApiResult<void>> => {
    if (!firebaseAuth) return { data: null, error: { code: 'SERVICE_NOT_CONFIGURED', message: 'إعداد خدمة البيانات غير مكتمل.' } }
    try { await signOut(firebaseAuth); return { data: undefined, error: null } }
    catch (error) { return { data: null, error: firebaseError(error) } }
  },
}

type EmployeeRow = { firebaseUid?: string | null; employeeCode: string; fullName: string; email: string; department?: string | null; weeklyOffDays?: number[]; monthlyOffDates?: string[]; shiftId?: string; extraWorkDates?: string[]; isActive: boolean; deviceStatus?: Employee['device'] }
type VacationRow = {
  id: string; employeeFirebaseUid?: string; employeeCode?: string; employeeName?: string; employee?: { employeeCode: string; fullName: string } | null
  vacationType: string; startDate: string; endDate: string; totalWorkingDays?: number | null; status: string
  requestNote?: string | null; decisionNote?: string | null; createdAt?: string; approvalUids?: string[]
}
type HolidayRow = {
  id: string; holidayName: string; holidayDate: string; category: string; announcementSource?: string | null
  sourceUrl?: string | null; confirmationStatus: string; notes?: string | null
}
type AttendanceRow = {
  employeeFirebaseUid?: string | null; employeeCode?: string; employeeName?: string; employee?: { employeeCode?: string; fullName?: string } | null
  workDate: string; checkInAt?: string | null; checkOutAt?: string | null; status?: string | null
  locationCheckStatus?: string | null; overtime?: boolean; arrivalClassification?: Attendance['arrivalClassification']; locationId?: string | null
}
type RowCollection<T> = { employees?: T[]; devices?: T[]; vacations?: T[]; officialHolidays?: T[]; attendances?: T[]; workLocations?: T[]; monthlyReports?: T[]; moderatorAccesses?: T[]; weeklyHolidayRules?: T[]; adminLogs?: T[]; departments?: T[]; employeeRequests?: T[]; workShifts?: T[] }

const asArray = <T>(value: T[] | null | undefined): T[] => value ?? []
const managerRole = (role: SystemRole | null | undefined) => role === 'owner' || role === 'manager' || role === 'moderator'
const monthRange = (year: number, month: number) => ({
  fromDate: `${year}-${String(month).padStart(2, '0')}-01`,
  toDate: `${year}-${String(month).padStart(2, '0')}-${String(new Date(Date.UTC(year, month, 0)).getUTCDate()).padStart(2, '0')}`,
})
const yearRange = (year: number) => ({ fromDate: `${year}-01-01`, toDate: `${year}-12-31` })
const cairoToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const currentRange = () => { const today = cairoToday(); return monthRange(Number(today.slice(0, 4)), Number(today.slice(5, 7))) }
const displayTime = (timestamp?: string | null) => timestamp
  ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Africa/Cairo' }).format(new Date(timestamp))
  : undefined

function employeeFromRow(row: EmployeeRow): Employee {
  return { id: row.employeeCode, accountUid: row.firebaseUid || undefined, name: row.fullName, email: row.email, department: row.department ?? '', weeklyOffDays: row.weeklyOffDays, monthlyOffDates: row.monthlyOffDates, shiftId: row.shiftId ?? '', extraWorkDates: row.extraWorkDates ?? [], active: row.isActive, device: row.deviceStatus ?? 'unknown' }
}

function mapAttendance(row: AttendanceRow): Attendance {
  const raw = row.status?.toLocaleLowerCase() ?? ''
  const status: Attendance['status'] = raw === 'late' ? 'late'
    : raw === 'present' ? 'present'
      : raw === 'on_leave' || raw === 'on-leave' ? 'leave'
        : raw === 'official_holiday' ? 'official-holiday'
          : raw === 'weekly_holiday' ? 'weekly-holiday' : 'absent'
  return {
    id: `${row.employeeFirebaseUid ?? row.employee?.employeeCode ?? row.employeeCode ?? 'employee'}:${row.workDate}`,
    employeeId: row.employee?.employeeCode ?? row.employeeCode ?? row.employeeFirebaseUid ?? '',
    employeeName: row.employee?.fullName ?? row.employeeName ?? '',
    date: row.workDate,
    checkIn: displayTime(row.checkInAt),
    checkOut: displayTime(row.checkOutAt),
    status,
    gpsVerified: row.locationCheckStatus === 'INSIDE' ? true : row.locationCheckStatus === 'OUTSIDE' ? false : null,
    locationId: row.locationId ?? undefined,
    overtime: row.overtime === true,
    arrivalClassification: row.arrivalClassification,
  }
}

const proposedStatusCodes = {
  PRESENT: 'present', LATE: 'late', ABSENT: 'absent', ON_LEAVE: 'leave',
  OFFICIAL_HOLIDAY: 'official-holiday', WEEKLY_HOLIDAY: 'weekly-holiday',
} as const

const vacationTypeLabels: Record<string, string> = { ANNUAL: 'سنوية', SICK: 'مرضية', EMERGENCY: 'طارئة', UNPAID: 'بدون أجر', OTHER: 'أخرى' }
function vacationTypeCode(type: string): string {
  const normalized = type.trim().toLocaleLowerCase()
  if (normalized === 'سنوية' || normalized === 'annual') return 'ANNUAL'
  if (normalized === 'مرضية' || normalized === 'sick') return 'SICK'
  if (normalized === 'طارئة' || normalized === 'emergency') return 'EMERGENCY'
  if (normalized === 'بدون أجر' || normalized === 'unpaid') return 'UNPAID'
  return 'OTHER'
}
function mapVacation(row: VacationRow): Vacation {
  const start = new Date(`${row.startDate}T00:00:00Z`)
  const end = new Date(`${row.endDate}T00:00:00Z`)
  const totalDays = Math.max(0, Math.floor((end.getTime() - start.getTime()) / 86400000) + 1)
  return {
    id: row.id,
    employeeId: row.employee?.employeeCode ?? row.employeeCode ?? row.employeeFirebaseUid ?? '',
    employeeName: row.employee?.fullName ?? row.employeeName ?? '',
    type: vacationTypeLabels[row.vacationType] ?? row.vacationType,
    startDate: row.startDate,
    endDate: row.endDate,
    totalDays,
    status: row.status.toLocaleLowerCase() as Vacation['status'],
    approvals: row.approvalUids ?? [],
    notes: row.decisionNote || row.requestNote || '',
  }
}

const holidayCategories: Record<string, OfficialHoliday['category']> = { NATIONAL: 'national', RELIGIOUS: 'religious', GOVERNMENT: 'government', POSTPONED: 'postponed', ADMIN_SPECIAL: 'special', WEEKLY: 'weekly' }
function holidayCategoryCode(category: OfficialHoliday['category']): string {
  return ({ national: 'NATIONAL', religious: 'RELIGIOUS', government: 'GOVERNMENT', postponed: 'POSTPONED', special: 'ADMIN_SPECIAL', weekly: 'WEEKLY' })[category]
}
function mapHoliday(row: HolidayRow): OfficialHoliday {
  return {
    id: row.id, name: row.holidayName, date: row.holidayDate,
    category: holidayCategories[row.category] ?? 'special', announcementSource: row.announcementSource ?? '',
    sourceUrl: row.sourceUrl ?? '', confirmed: row.confirmationStatus === 'CONFIRMED', notes: row.notes ?? '',
  }
}

async function saveEmployeeRecord(employee: Employee, previous?: Employee): Promise<ApiResult<Employee>> {
  if (!/^\d{5}$/.test(employee.id)) return { data: null, error: { code: 'INVALID_EMPLOYEE_CODE', message: 'رقم الموظف يجب أن يتكون من خمسة أرقام.' } }
  if (employee.name.trim().length < 2 || !employee.email.trim()) return { data: null, error: { code: 'INVALID_EMPLOYEE', message: 'أدخل الاسم والبريد الإلكتروني للموظف.' } }
  const variables = {
    employeeCode: employee.id,
    firebaseUid: employee.accountUid?.trim() || null,
    fullName: employee.name.trim(),
    email: employee.email.trim().toLowerCase(),
    department: employee.department.trim(),
    weeklyOffDays: employee.weeklyOffDays ?? [],
    monthlyOffDates: employee.monthlyOffDates ?? [],
    shiftId: employee.shiftId ?? '',
    isActive: employee.active,
    deviceStatus: employee.device,
  }
  const result = previous
    ? await runMutation<{ employee?: EmployeeRow }, typeof variables & { existingCode: string }>('UpdateEmployee', { ...variables, existingCode: previous.id })
    : await runMutation<{ employee?: EmployeeRow }, typeof variables>('CreateEmployee', variables)
  if (result.error) return { data: null, error: result.error }

  const row = result.data?.employee
  return { data: row ? employeeFromRow(row) : employee, error: null }
}

async function deleteEmployeeRecord(employeeCode: string): Promise<ApiResult<void>> {
  const result = await runMutation<{ deleted?: number }, { employeeCode: string }>('DeleteEmployee', { employeeCode })
  if (result.error) return { data: null, error: result.error }
  return { data: undefined, error: null }
}

export const employeeService = {
  getEmployees: async (): Promise<ApiResult<Employee[]>> => {
    const result = await runQuery<RowCollection<EmployeeRow>, Record<string, never>>('ListEmployees', {})
    return result.error ? { data: null, error: result.error } : { data: asArray(result.data?.employees).map(employeeFromRow), error: null }
  },
  getEmployee: async (id: string): Promise<ApiResult<Employee>> => {
    const result = await employeeService.getEmployees()
    if (result.error) return { data: null, error: result.error }
    const employee = result.data?.find(item => item.id === id || item.accountUid === id)
    return employee ? { data: employee, error: null } : { data: null, error: { code: 'NOT_FOUND', message: 'لم يُعثر على الموظف المطلوب.' } }
  },
  saveSchedule: async (employeeCode: string, schedule: { weeklyOffDays: number[]; monthlyOffDates: string[]; shiftId?: string }): Promise<ApiResult<void>> => {
    const result = await runMutation<{ employee_schedule_saved?: boolean }, typeof schedule & { employeeCode: string }>('SaveEmployeeSchedule', { employeeCode, ...schedule })
    return result.error ? { data: null, error: result.error } : { data: undefined, error: null }
  },
  promoteToModerator: async (employeeCode: string): Promise<ApiResult<void>> => {
    const employee = await employeeService.getEmployee(employeeCode)
    if (!employee.data?.accountUid) return { data: null, error: { code: 'ACCOUNT_NOT_LINKED', message: 'يجب أن يسجل الموظف الدخول مرة واحدة لربط حسابه قبل ترقيته.' } }
    const result = await runMutation<{ moderator?: unknown }, { firebaseUid: string; email: string; enabled: boolean }>('SaveModeratorAccess', { firebaseUid: employee.data.accountUid, email: employee.data.email, enabled: true })
    return result.error ? { data: null, error: result.error } : { data: undefined, error: null }
  },
  getCurrentEmployee: async (): Promise<ApiResult<Employee | null>> => {
    const session = await authService.getCurrentUser()
    if (session.error) return { data: null, error: session.error }
    if (!session.data) return { data: null, error: { code: 'AUTH_REQUIRED', message: 'سجّل الدخول أولاً.' } }
    const result = await runQuery<RowCollection<EmployeeRow>, Record<string, never>>('GetMyEmployeeProfile', {})
    if (result.error) return { data: null, error: result.error }
    const row = result.data?.employees?.[0]
    return { data: row ? employeeFromRow(row) : null, error: null }
  },
  createEmployee: (employee: Employee) => saveEmployeeRecord(employee),
  updateEmployee: async (id: string, updates: Partial<Employee>): Promise<ApiResult<Employee>> => {
    const current = await employeeService.getEmployee(id)
    if (current.error || !current.data) return { data: null, error: current.error ?? { code: 'NOT_FOUND', message: 'لم يُعثر على الموظف.' } }
    return saveEmployeeRecord({ ...current.data, ...updates, id: current.data.id }, current.data)
  },
  resetDevice: async (employeeCode: string): Promise<ApiResult<Employee>> => {
    const result = await runMutation<{ reset?: number }, { employeeCode: string }>('ResetEmployeeDevice', { employeeCode })
    if (result.error) return { data: null, error: result.error }
    const current = await employeeService.getEmployee(employeeCode)
    if (current.error || !current.data) return { data: null, error: current.error ?? { code: 'NOT_FOUND', message: 'لم يُعثر على الموظف.' } }
    return { data: { ...current.data, device: 'unassigned' }, error: null }
  },
  deleteEmployee: (id: string) => deleteEmployeeRecord(id),
}

type DeviceRow = { label?: string | null; platform?: string | null; status: string; lastSeenAt?: string | null }
let inMemoryDeviceKey = ''

function detectedDeviceIdentity() {
  const storageKey = 'ru-here-device-installation-v1'
  let deviceKey = ''
  try {
    deviceKey = window.localStorage.getItem(storageKey) ?? ''
    if (!deviceKey) {
      deviceKey = globalThis.crypto?.randomUUID?.() ?? `install-${Date.now()}-${Math.random().toString(36).slice(2)}`
      window.localStorage.setItem(storageKey, deviceKey)
    }
  } catch {
    deviceKey = inMemoryDeviceKey || globalThis.crypto?.randomUUID?.() || `session-${Date.now()}-${Math.random().toString(36).slice(2)}`
  }
  inMemoryDeviceKey = deviceKey
  const agent = navigator.userAgent
  const platform = /iPhone|iPad|iPod/i.test(agent) ? 'iOS'
    : /Android/i.test(agent) ? 'Android'
      : /Windows/i.test(agent) ? 'Windows'
        : /Macintosh|Mac OS X/i.test(agent) ? 'macOS'
          : /Linux/i.test(agent) ? 'Linux' : 'غير معروف'
  const browser = /Edg\//i.test(agent) ? 'Edge'
    : /Firefox\//i.test(agent) ? 'Firefox'
      : /Chrome\//i.test(agent) ? 'Chrome'
        : /Safari\//i.test(agent) ? 'Safari' : 'متصفح'
  return { deviceKey, platform, label: `${platform} · ${browser}` }
}

export const deviceService = {
  registerCurrentDevice: async (): Promise<ApiResult<Device>> => {
    const identity = detectedDeviceIdentity()
    const result = await runMutation<{ device?: DeviceRow }, { deviceKey: string; label: string; platform: string }>('RegisterMyDevice', identity)
    if (result.error) return { data: null, error: result.error }
    const device = result.data?.device
    if (!device) return { data: null, error: { code: 'DEVICE_NOT_RETURNED', message: 'لم يُرجع النظام بيانات الجهاز المسجل.' } }
    return { data: {
      status: device.status.toLowerCase() === 'assigned' ? 'assigned' : 'unassigned',
      label: device.label ?? identity.label,
      platform: device.platform ?? identity.platform,
      lastSeenAt: device.lastSeenAt ?? undefined,
    }, error: null }
  },
}

async function loadAttendanceRows(filters?: { from?: string; to?: string; employeeId?: string }): Promise<ApiResult<Attendance[]>> {
  const session = await authService.getCurrentUser()
  if (session.error) return { data: null, error: session.error }
  if (!session.data) return { data: null, error: { code: 'AUTH_REQUIRED', message: 'سجّل الدخول لعرض سجلات الحضور.' } }
  const range = filters?.from && filters?.to ? { fromDate: filters.from, toDate: filters.to } : currentRange()
  if (session.data.role === 'employee') {
    const result = await runQuery<RowCollection<AttendanceRow>, Record<string, never>>('GetMyAttendance', {})
    if (result.error) return { data: null, error: result.error }
    return { data: asArray(result.data?.attendances).map(mapAttendance).filter(item => item.date >= range.fromDate && item.date <= range.toDate), error: null }
  }
  if (!managerRole(session.data.role)) return { data: null, error: { code: 'ROLE_NOT_ALLOWED', message: 'هذه البيانات متاحة للمشرفين المخولين فقط.' } }
  if (filters?.employeeId) {
    const result = await runQuery<RowCollection<AttendanceRow>, { employeeCode: string; fromDate: string; toDate: string }>('ListAttendanceForEmployeeByRange', { employeeCode: filters.employeeId, ...range })
    return result.error ? { data: null, error: result.error } : { data: asArray(result.data?.attendances).map(mapAttendance), error: null }
  }
  const result = await runQuery<RowCollection<AttendanceRow>, { fromDate: string; toDate: string }>('ListAttendanceByRange', range)
  return result.error ? { data: null, error: result.error } : { data: asArray(result.data?.attendances).map(mapAttendance), error: null }
}

/** Derives absence rows for closed eligible workdays without inserting synthetic attendance records. */
async function loadDerivedAbsenceRows(filters?: { from?: string; to?: string; employeeId?: string }): Promise<ApiResult<Attendance[]>> {
  const session = await authService.getCurrentUser()
  if (session.error) return { data: null, error: session.error }
  if (!session.data || !managerRole(session.data.role)) return { data: null, error: { code: 'ROLE_NOT_ALLOWED', message: 'تقارير الغياب متاحة للمالك والمشرفين فقط.' } }
  const requested = filters?.from && filters?.to ? { from: filters.from, to: filters.to } : (() => { const current = currentRange(); return { from: current.fromDate, to: current.toDate } })()
  const today = cairoToday()
  const yesterdayDate = new Date(`${today}T00:00:00Z`)
  yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1)
  const closedThrough = yesterdayDate.toISOString().slice(0, 10)
  const range = { from: requested.from, to: requested.to < closedThrough ? requested.to : closedThrough }
  if (range.to < range.from) return { data: [], error: null }
  const [employees, attendance, holidays, vacations] = await Promise.all([
    employeeService.getEmployees(),
    loadAttendanceRows(range),
    holidayService.getOfficialHolidaysInRange(range.from, range.to),
    vacationService.getVacations(),
  ])
  const error = employees.error ?? attendance.error ?? holidays.error ?? vacations.error
  if (error) return { data: null, error }
  const confirmedHolidays = asArray(holidays.data).filter(item => item.category === 'weekly' || item.confirmed).map(item => ({ date: item.date }))
  const actualRows = asArray(attendance.data)
  const vacationRows = asArray(vacations.data)
  const employeesInScope = asArray(employees.data).filter(item => item.active && (!filters?.employeeId || item.id === filters.employeeId))
  const completedDays = new Set(actualRows
    .filter(row => (row.status === 'present' || row.status === 'late') && Boolean(row.checkIn?.trim()) && Boolean(row.checkOut?.trim()))
    .map(row => `${row.employeeId}:${row.date}`))
  const explicitAbsences = new Set(actualRows.filter(row => row.status === 'absent').map(row => `${row.employeeId}:${row.date}`))
  const absences: Attendance[] = []
  for (const employee of employeesInScope) {
    const employeeVacations = vacationRows.filter(item => item.employeeId === employee.id)
    const eligibleDates = getEligibleWorkingDates(range.from, range.to, {
      holidays: [...confirmedHolidays, ...(employee.monthlyOffDates ?? []).map(date => ({ date }))],
      weeklyOffDays: employee.weeklyOffDays ?? [],
      vacations: employeeVacations.map(item => ({ startDate: item.startDate, endDate: item.endDate, status: item.status })),
    })
    for (const date of eligibleDates) {
      const key = `${employee.id}:${date}`
      if (!completedDays.has(key) && !explicitAbsences.has(key)) {
        absences.push({ id: `derived-absence:${employee.id}:${date}`, employeeId: employee.id, employeeName: employee.name, date, status: 'absent', gpsVerified: null })
      }
    }
  }
  return { data: absences, error: null }
}

export const attendanceService = {
  getAttendance: loadAttendanceRows,
  getAbsenceReport: loadDerivedAbsenceRows,
  /** Client-side geofence preview only; browser coordinates are not trusted security evidence. */
  verifyAttendanceLocation: async (payload: { latitude: number; longitude: number; requiredLocationId?: string }): Promise<ApiResult<GeofenceVerification>> => {
    const locations = await locationService.getWorkLocations()
    if (locations.error) return { data: null, error: locations.error }
    if (!locations.data?.length) return { data: null, error: { code: 'WORK_LOCATION_NOT_CONFIGURED', message: 'لم يحدد المالك أو المدير مواقع العمل بعد.' } }
    const radians = (degrees: number) => degrees * Math.PI / 180
    const earthRadius = 6371000
    const eligibleLocations = payload.requiredLocationId
      ? locations.data.filter(location => location.id === payload.requiredLocationId)
      : locations.data
    if (!eligibleLocations.length) return { data: null, error: { code: 'CHECKIN_LOCATION_MISSING', message: 'تعذر تحديد موقع تسجيل الحضور. اطلب من المسؤول مراجعة السجل.' } }
    const inside = eligibleLocations.some(location => {
      const lat1 = radians(location.latitude); const lat2 = radians(payload.latitude)
      const latDelta = lat2 - lat1; const lngDelta = radians(payload.longitude - location.longitude)
      const a = Math.sin(latDelta / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(lngDelta / 2) ** 2
      const distanceMeters = earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
      return distanceMeters <= location.radiusMeters
    })
    return { data: { geofenceStatus: inside ? 'inside' : 'outside' }, error: null }
  },
  registerCheckIn: (payload: { latitude: number; longitude: number }) => registerAttendanceAction('check-in', payload),
  registerCheckOut: (payload: { latitude: number; longitude: number }) => registerAttendanceAction('check-out', payload),
  updateAttendance: async (_id: string, updates: Partial<Attendance>): Promise<ApiResult<Attendance>> => {
    if (!updates.employeeId || !updates.date) return { data: null, error: { code: 'INVALID_ATTENDANCE', message: 'يجب تحديد الموظف وتاريخ سجل الحضور.' } }
    const record = updates as Attendance
    if ((record.status === 'present' || record.status === 'late') && (!record.checkIn || !record.checkOut)) {
      return { data: null, error: { code: 'INCOMPLETE_ATTENDANCE', message: 'لا يُعتمد يوم الحضور إلا بعد إدخال وقتي الحضور والانصراف.' } }
    }
    const timestampFor = (time?: string) => {
      if (!time) return null
      const value = new Date(`${record.date}T${time}:00`)
      return Number.isNaN(value.valueOf()) ? null : value.toISOString()
    }
    const result = await runMutation<{ attendance?: unknown }, {
      employeeCode: string; workDate: string; checkInAt: string | null; checkOutAt: string | null; status: string; locationCheckStatus: string
    }>('UpdateAttendance', {
      employeeCode: record.employeeId, workDate: record.date, checkInAt: timestampFor(record.checkIn),
      checkOutAt: timestampFor(record.checkOut), status: record.status.replace(/-/g, '_').toUpperCase(),
      locationCheckStatus: record.gpsVerified === true ? 'INSIDE' : record.gpsVerified === false ? 'OUTSIDE' : 'UNKNOWN',
    })
    if (result.error) return { data: null, error: result.error }
    const refreshed = await loadAttendanceRows({ from: record.date, to: record.date })
    const saved = refreshed.data?.find(item => item.employeeId === record.employeeId && item.date === record.date)
    return saved ? { data: saved, error: null } : refreshed.error ? { data: null, error: refreshed.error } : { data: { ...record, id: `${record.employeeId}:${record.date}` }, error: null }
  },
  getAttendanceStatistics: async (filters?: { from?: string; to?: string; employeeId?: string }): Promise<ApiResult<AttendanceStatistics>> => {
    const requestedRange = filters?.from && filters?.to ? { from: filters.from, to: filters.to } : (() => { const current = currentRange(); return { from: current.fromDate, to: current.toDate } })()
    const today = cairoToday()
    const range = { ...requestedRange, to: requestedRange.to > today ? today : requestedRange.to }
    const session = await authService.getCurrentUser()
    if (session.error) return { data: null, error: session.error }
    if (!session.data) return { data: null, error: { code: 'AUTH_REQUIRED', message: 'سجّل الدخول لعرض الإحصاءات.' } }
    const [attendance, holidays, vacations, weekly] = await Promise.all([
      loadAttendanceRows({ ...range, employeeId: filters?.employeeId }),
      holidayService.getOfficialHolidaysInRange(range.from, range.to),
      vacationService.getVacations(),
      runQuery<RowCollection<{ weekday: number }>, Record<string, never>>('ListWeeklyHolidayRules', {}),
    ])
    const firstError = attendance.error ?? holidays.error ?? vacations.error ?? weekly.error
    if (firstError) return { data: null, error: firstError }
    const weeklyDays = asArray(weekly.data?.weeklyHolidayRules).map(rule => rule.weekday % 7)
    const records = asArray(attendance.data)
    const selectedVacations = asArray(vacations.data)
    let employeeIds: string[]
    let employeeProfiles: Employee[] = []
    if (session.data.role === 'employee') {
      const profile = await employeeService.getCurrentEmployee()
      if (profile.error) return { data: null, error: profile.error }
      if (!profile.data) return { data: null, error: { code: 'EMPLOYEE_PROFILE_MISSING', message: 'لا يوجد ملف موظف مرتبط بهذا الحساب.' } }
      employeeProfiles = [profile.data]
      employeeIds = [profile.data.id]
    } else {
      const employees = await employeeService.getEmployees()
      if (employees.error) return { data: null, error: employees.error }
      employeeProfiles = asArray(employees.data).filter(employee => employee.active)
      employeeIds = filters?.employeeId ? [filters.employeeId] : employeeProfiles.map(employee => employee.id)
      if (employeeIds.length === 0) return { data: null, error: { code: 'NO_EMPLOYEES', message: 'لا توجد ملفات موظفين لحساب الإحصاءات.' } }
    }
    let eligibleDaysTotal = 0
    let absentDays = 0
    let approvedVacationDays = 0
    const completedEligibleDays = new Set<string>()
    const lateEligibleDays = new Set<string>()
    for (const employeeId of employeeIds) {
      const employee = employeeProfiles.find(item => item.id === employeeId)
      const employeeWeeklyDays = employee?.weeklyOffDays ?? weeklyDays
      const employeeVacations = selectedVacations.filter(item => item.employeeId === employeeId)
      const eligibleDays = getEligibleWorkingDates(range.from, range.to, {
        holidays: [...asArray(holidays.data).filter(item => item.category === 'weekly' || item.confirmed).map(item => ({ date: item.date })), ...(employee?.monthlyOffDates ?? []).map(date => ({ date }))],
        weeklyOffDays: employeeWeeklyDays,
        vacations: employeeVacations.map(item => ({ startDate: item.startDate, endDate: item.endDate, status: item.status })),
      })
      const employeeRecords = records.filter(item => item.employeeId === employeeId)
      const lastClosedWorkday = new Date(`${today}T00:00:00Z`)
      lastClosedWorkday.setUTCDate(lastClosedWorkday.getUTCDate() - 1)
      const absenceCutoff = lastClosedWorkday.toISOString().slice(0, 10)
      const completedDates = new Set(employeeRecords.filter(item => (item.status === 'present' || item.status === 'late') && item.checkIn && item.checkOut).map(item => item.date))
      eligibleDaysTotal += eligibleDays.filter(date => date < today || completedDates.has(date)).length
      absentDays += eligibleDays.filter(date => date <= absenceCutoff && !completedDates.has(date)).length
      const eligibleDateSet = new Set(eligibleDays)
      for (const record of employeeRecords) {
        const key = `${record.employeeId}:${record.date}`
        if (eligibleDateSet.has(record.date) && isCompletedAttendanceDay(record)) {
          completedEligibleDays.add(key)
          if (record.status === 'late') lateEligibleDays.add(key)
        }
      }
      approvedVacationDays += employeeVacations.filter(item => item.status === 'approved' && item.startDate <= range.to && item.endDate >= range.from)
        .reduce((sum, item) => sum + Math.max(0, Math.floor((Math.min(Date.parse(`${item.endDate}T00:00:00Z`), Date.parse(`${range.to}T00:00:00Z`)) - Math.max(Date.parse(`${item.startDate}T00:00:00Z`), Date.parse(`${range.from}T00:00:00Z`))) / 86400000) + 1), 0)
    }
    const completed = completedEligibleDays.size
    const late = lateEligibleDays.size
    return { data: {
      presentDays: completed,
      absentDays,
      approvedVacationDays,
      lateArrivals: late,
      attendancePercentage: eligibleDaysTotal ? Math.min(100, Math.round(completed / eligibleDaysTotal * 1000) / 10) : 0,
    }, error: null }
  },
  getMonthlyAttendanceReport: async (year: number, month: number) => {
    const range = monthRange(year, month)
    const result = await loadAttendanceRows({ from: range.fromDate, to: range.toDate })
    return result.error ? { data: null, error: result.error } : { data: { year, month, generatedAt: new Date().toISOString(), attendance: result.data ?? [] }, error: null }
  },
}

async function registerAttendanceAction(action: 'check-in' | 'check-out', coordinates: { latitude: number; longitude: number }): Promise<ApiResult<import('../types').AttendanceActionResult>> {
  if (!Number.isFinite(coordinates.latitude) || Math.abs(coordinates.latitude) > 90 || !Number.isFinite(coordinates.longitude) || Math.abs(coordinates.longitude) > 180) {
    return { data: null, error: { code: 'INVALID_COORDINATES', message: 'تعذر التحقق من موقع الجهاز. اسمح بالوصول إلى الموقع وحاول مجدداً.' } }
  }
  const device = await deviceService.registerCurrentDevice()
  if (device.error) return { data: null, error: device.error }
  const operation = action === 'check-in' ? 'RegisterCheckIn' : 'RegisterCheckOut'
  const result = await runMutation<{ attendance?: AttendanceRow | null }, typeof coordinates>(operation, coordinates)
  if (result.error) return { data: null, error: result.error }
  const row = result.data?.attendance
  return { data: { geofenceStatus: 'inside', attendance: row ? mapAttendance(row) : null }, error: null }
}

async function loadVacationRows(): Promise<ApiResult<Vacation[]>> {
  const session = await authService.getCurrentUser()
  if (session.error) return { data: null, error: session.error }
  if (!session.data) return { data: null, error: { code: 'AUTH_REQUIRED', message: 'سجّل الدخول لعرض طلبات الإجازة.' } }
  const result = session.data.role === 'employee'
    ? await runQuery<RowCollection<VacationRow>, Record<string, never>>('GetMyVacations', {})
    : await runQuery<RowCollection<VacationRow>, Record<string, never>>('ListVacationRequests', {})
  return result.error ? { data: null, error: result.error } : { data: asArray(result.data?.vacations).map(mapVacation), error: null }
}

async function refetchVacation(id: string): Promise<ApiResult<Vacation>> {
  const result = await loadVacationRows()
  if (result.error) return { data: null, error: result.error }
  const item = result.data?.find(vacation => vacation.id === id)
  return item ? { data: item, error: null } : { data: null, error: { code: 'REFRESH_REQUIRED', message: 'تم إرسال التغيير، لكن تعذر تحميل السجل المحدّث.' } }
}

export const vacationService = {
  getVacations: loadVacationRows,
  createVacation: async (vacation: Omit<Vacation, 'id' | 'status'>): Promise<ApiResult<Vacation>> => {
    if (vacation.endDate < vacation.startDate) return { data: null, error: { code: 'INVALID_DATE_RANGE', message: 'تاريخ نهاية الإجازة يسبق تاريخ بدايتها.' } }
    const session = await authService.getCurrentUser()
    if (!session.data) return { data: null, error: session.error ?? { code: 'AUTH_REQUIRED', message: 'سجّل الدخول لإرسال طلب الإجازة.' } }
    if (session.data.role === 'employee') {
      const result = await runMutation<{ vacation?: { id: string } }, { vacationType: string; startDate: string; endDate: string; requestNote?: string }>('CreateVacationRequest', {
        vacationType: vacationTypeCode(vacation.type), startDate: vacation.startDate, endDate: vacation.endDate, requestNote: vacation.notes,
      })
      if (result.error) return { data: null, error: result.error }
      const id = result.data?.vacation?.id
      return id ? refetchVacation(id) : { data: null, error: { code: 'MISSING_MUTATION_KEY', message: 'أُرسل الطلب دون معرّف سجل لإعادة تحميله.' } }
    }
    if (!managerRole(session.data.role)) return { data: null, error: { code: 'ROLE_NOT_ALLOWED', message: 'لا يمكن لهذا الحساب إنشاء طلب إجازة.' } }
    const result = await runMutation<{ vacation?: { id: string } }, { employeeCode: string; vacationType: string; startDate: string; endDate: string; requestNote?: string }>('CreateAdminVacationRequest', {
      employeeCode: vacation.employeeId, vacationType: vacationTypeCode(vacation.type), startDate: vacation.startDate, endDate: vacation.endDate, requestNote: vacation.notes,
    })
    if (result.error) return { data: null, error: result.error }
    const id = result.data?.vacation?.id
    return id ? refetchVacation(id) : { data: null, error: { code: 'MISSING_MUTATION_KEY', message: 'أُرسل الطلب دون معرّف سجل لإعادة تحميله.' } }
  },
  approveVacation: async (id: string): Promise<ApiResult<Vacation>> => {
    const result = await runMutation<{ vacation_update?: unknown }, { id: string; decisionNote?: string }>('ApproveVacation', { id })
    return result.error ? { data: null, error: result.error } : refetchVacation(id)
  },
  rejectVacation: async (id: string): Promise<ApiResult<Vacation>> => {
    const result = await runMutation<{ vacation_update?: unknown }, { id: string; decisionNote?: string }>('RejectVacation', { id })
    return result.error ? { data: null, error: result.error } : refetchVacation(id)
  },
  updateVacation: async (id: string, updates: Partial<Vacation>): Promise<ApiResult<Vacation>> => {
    if (updates.startDate && updates.endDate && updates.endDate < updates.startDate) return { data: null, error: { code: 'INVALID_DATE_RANGE', message: 'تاريخ نهاية الإجازة يسبق تاريخ بدايتها.' } }
    const current = (await loadVacationRows()).data?.find(item => item.id === id)
    if (!current) return { data: null, error: { code: 'NOT_FOUND', message: 'لم يُعثر على طلب الإجازة.' } }
    const result = await runMutation<{ vacation_update?: unknown }, { id: string; vacationType: string; startDate: string; endDate: string; requestNote?: string }>('UpdateVacationRequest', {
      id, vacationType: vacationTypeCode(updates.type ?? current.type), startDate: updates.startDate ?? current.startDate,
      endDate: updates.endDate ?? current.endDate, requestNote: updates.notes ?? current.notes,
    })
    return result.error ? { data: null, error: result.error } : refetchVacation(id)
  },
  deleteVacation: async (id: string): Promise<ApiResult<void>> => {
    const result = await runMutation<{ deleted?: number }, { id: string }>('DeleteVacation', { id })
    return result.error ? { data: null, error: result.error } : { data: undefined, error: null }
  },
}

async function loadHolidayRange(fromDate: string, toDate: string): Promise<ApiResult<OfficialHoliday[]>> {
  const result = await runQuery<RowCollection<HolidayRow>, { fromDate: string; toDate: string }>('ListOfficialHolidaysForRange', { fromDate, toDate })
  return result.error ? { data: null, error: result.error } : { data: asArray(result.data?.officialHolidays).map(mapHoliday), error: null }
}
async function refetchHoliday(id: string): Promise<ApiResult<OfficialHoliday>> {
  const result = await runQuery<RowCollection<HolidayRow>, { id: string }>('GetOfficialHolidayById', { id })
  if (result.error) return { data: null, error: result.error }
  const row = result.data?.officialHolidays?.[0]
  return row ? { data: mapHoliday(row), error: null } : { data: null, error: { code: 'REFRESH_REQUIRED', message: 'تعذر تحميل العطلة بعد حفظها.' } }
}

export const holidayService = {
  getOfficialHolidays: (year = new Date().getFullYear()) => loadHolidayRange(yearRange(year).fromDate, yearRange(year).toDate),
  getOfficialHolidaysInRange: loadHolidayRange,
  createHoliday: async (holiday: Omit<OfficialHoliday, 'id'>): Promise<ApiResult<OfficialHoliday>> => {
    const result = await runMutation<{ officialHoliday?: { id: string } }, { holidayName: string; holidayDate: string; category: string; announcementSource?: string; sourceUrl?: string; confirmationStatus: string; notes?: string }>('CreateOfficialHoliday', {
      holidayName: holiday.name, holidayDate: holiday.date, category: holidayCategoryCode(holiday.category),
      announcementSource: holiday.announcementSource, sourceUrl: holiday.sourceUrl, confirmationStatus: holiday.confirmed ? 'CONFIRMED' : 'PENDING', notes: holiday.notes,
    })
    if (result.error) return { data: null, error: result.error }
    const id = result.data?.officialHoliday?.id
    return id ? refetchHoliday(id) : { data: null, error: { code: 'MISSING_MUTATION_KEY', message: 'أُرسلت العطلة دون معرّف سجل لإعادة تحميلها.' } }
  },
  updateHoliday: async (id: string, holiday: Partial<OfficialHoliday>): Promise<ApiResult<OfficialHoliday>> => {
    const existing = await refetchHoliday(id)
    if (existing.error || !existing.data) return { data: null, error: existing.error ?? { code: 'NOT_FOUND', message: 'لم يُعثر على العطلة.' } }
    const value = { ...existing.data, ...holiday }
    const result = await runMutation<{ officialHoliday_update?: unknown }, Record<string, unknown>>('UpdateOfficialHoliday', {
      id, holidayName: value.name, holidayDate: value.date, category: holidayCategoryCode(value.category),
      announcementSource: value.announcementSource, sourceUrl: value.sourceUrl, confirmationStatus: value.confirmed ? 'CONFIRMED' : 'PENDING', notes: value.notes,
    })
    return result.error ? { data: null, error: result.error } : refetchHoliday(id)
  },
  deleteHoliday: async (id: string): Promise<ApiResult<void>> => {
    const result = await runMutation<{ officialHoliday_delete?: unknown }, { id: string }>('DeleteOfficialHoliday', { id })
    return result.error ? { data: null, error: result.error } : { data: undefined, error: null }
  },
}

export const weeklyHolidayService = {
  getWeekdays: async (): Promise<ApiResult<number[]>> => {
    const result = await runQuery<RowCollection<{ weekday: number }>, Record<string, never>>('ListWeeklyHolidayRules', {})
    return result.error
      ? { data: null, error: result.error }
      : { data: asArray(result.data?.weeklyHolidayRules).map(item => item.weekday).filter(day => Number.isInteger(day) && day >= 0 && day <= 6), error: null }
  },
  saveWeekdays: async (weekdays: number[]): Promise<ApiResult<number[]>> => {
    const uniqueDays = [...new Set(weekdays)]
    if (uniqueDays.some(day => !Number.isInteger(day) || day < 0 || day > 6)) return { data: null, error: { code: 'INVALID_WEEKDAY', message: 'اختر أياماً أسبوعية صالحة.' } }
    const result = await runMutation<{ weeklyHolidayRules_saved: boolean }, { weekdays: number[] }>('SaveWeeklyHolidayRules', { weekdays: uniqueDays })
    return result.error ? { data: null, error: result.error } : { data: uniqueDays, error: null }
  },
}

type WorkLocationRow = { id?: string; locationName: string; latitude?: number | null; longitude?: number | null; radiusMeters: number; isActive: boolean }
export const locationService = {
  getWorkLocations: async (): Promise<ApiResult<WorkLocation[]>> => {
    const result = await runQuery<RowCollection<WorkLocationRow>, Record<string, never>>('GetActiveWorkLocation', {})
    if (result.error) return { data: null, error: result.error }
    return { data: asArray(result.data?.workLocations).filter(row => row.isActive && typeof row.latitude === 'number' && typeof row.longitude === 'number').map(row => ({
      id: row.id ?? '', name: row.locationName, latitude: Number(row.latitude), longitude: Number(row.longitude), radiusMeters: Number(row.radiusMeters),
      geofenceStatus: row.isActive && Number(row.radiusMeters) > 0 ? 'configured' : 'not-configured',
    })), error: null }
  },
  getWorkLocation: async (): Promise<ApiResult<WorkLocation | null>> => {
    const result = await locationService.getWorkLocations()
    return result.error ? { data: null, error: result.error } : { data: result.data?.[0] ?? null, error: null }
  },
  updateWorkLocation: async (location: WorkLocation): Promise<ApiResult<WorkLocation>> => {
    if (!Number.isInteger(location.radiusMeters) || location.radiusMeters < 10 || location.radiusMeters > 10000 || !Number.isFinite(location.latitude) || !Number.isFinite(location.longitude) || Math.abs(location.latitude) > 90 || Math.abs(location.longitude) > 180) {
      return { data: null, error: { code: 'INVALID_LOCATION', message: 'الإحداثيات غير صالحة؛ يجب أن يكون نصف القطر بين ١٠ و١٠٠٠٠ متر.' } }
    }
    const result = await runMutation<{ workLocation_upsert?: { id?: string } }, { id?: string; locationName: string; latitude: number; longitude: number; radiusMeters: number }>('SaveWorkLocation', {
      id: location.id, locationName: location.name.trim(), latitude: location.latitude, longitude: location.longitude, radiusMeters: location.radiusMeters,
    })
    if (result.error) return { data: null, error: result.error }
    return { data: { ...location, id: result.data?.workLocation_upsert?.id ?? location.id, geofenceStatus: 'configured' }, error: null }
  },
  deleteWorkLocation: async (id: string): Promise<ApiResult<void>> => {
    const result = await runMutation<{ workLocation_deleted?: boolean }, { id: string }>('DeleteWorkLocation', { id })
    return result.error ? { data: null, error: result.error } : { data: undefined, error: null }
  },
}

export const departmentService = {
  getDepartments: async (): Promise<ApiResult<Department[]>> => {
    const result = await runQuery<RowCollection<{ id?: string; name: string; isActive: boolean }>, Record<string, never>>('ListDepartments', {})
    return result.error ? { data: null, error: result.error } : { data: asArray(result.data?.departments).map(item => ({ id: String(item.id ?? ''), name: item.name, active: item.isActive })), error: null }
  },
  saveDepartment: async (name: string, id?: string): Promise<ApiResult<Department>> => {
    const key = id ?? name.trim().toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
    const result = await runMutation<{ department_saved?: boolean }, { id: string; name: string; active: boolean }>('SaveDepartment', { id: key, name: name.trim(), active: true })
    return result.error ? { data: null, error: result.error } : { data: { id: key, name: name.trim(), active: true }, error: null }
  },
  deleteDepartment: async (id: string): Promise<ApiResult<void>> => {
    const result = await runMutation<{ department_deleted?: boolean }, { id: string }>('DeleteDepartment', { id })
    return result.error ? { data: null, error: result.error } : { data: undefined, error: null }
  },
}

export const shiftService = {
  getShifts: async (): Promise<ApiResult<WorkShift[]>> => {
    const result = await runQuery<RowCollection<{ id?: string; name: WorkShift['name']; startTime: string; checkInOpensAt: string; checkInClosesAt: string; checkOutOpensAt: string; checkOutClosesAt: string; isActive: boolean }>, Record<string, never>>('ListWorkShifts', {})
    return result.error ? { data: null, error: result.error } : { data: asArray(result.data?.workShifts).map(item => ({ id: String(item.id ?? ''), name: item.name, startTime: item.startTime, checkInOpensAt: item.checkInOpensAt, checkInClosesAt: item.checkInClosesAt, checkOutOpensAt: item.checkOutOpensAt, checkOutClosesAt: item.checkOutClosesAt, active: item.isActive })), error: null }
  },
  saveShift: async (shift: WorkShift): Promise<ApiResult<void>> => {
    const { active, ...fields } = shift
    const result = await runMutation<{ work_shift_saved?: boolean }, typeof fields & { active: boolean }>('SaveWorkShift', { ...fields, active })
    return result.error ? { data: null, error: result.error } : { data: undefined, error: null }
  },
}

export const employeeRequestService = {
  getRequests: async (): Promise<ApiResult<EmployeeRequest[]>> => {
    const session = await authService.getCurrentUser()
    if (session.error) return { data: null, error: session.error }
    const operation = session.data?.role === 'employee' ? 'GetMyEmployeeRequests' : 'ListEmployeeRequests'
    const result = await runQuery<RowCollection<Record<string, unknown>>, Record<string, never>>(operation, {})
    return result.error ? { data: null, error: result.error } : { data: asArray(result.data?.employeeRequests).map(row => ({
      id: String(row.id), employeeId: String(row.employeeCode ?? ''), employeeName: String(row.employeeName ?? ''),
      kind: row.requestType === 'ATTENDANCE_CORRECTION' ? 'attendance-correction' : row.requestType === 'MISSED_CHECK_IN' ? 'missed-check-in' : 'missed-check-out', status: String(row.status).toLowerCase() as EmployeeRequest['status'],
      workDate: String(row.workDate ?? ''), requestedTime: String(row.requestedAt ?? ''), notes: String(row.requestNote ?? ''),
      approvals: Array.isArray(row.approvalUids) ? row.approvalUids.map(String) : [],
      proposedCheckIn: row.proposedCheckInAt ? displayTime(String(row.proposedCheckInAt)) : undefined,
      proposedCheckOut: row.proposedCheckOutAt ? displayTime(String(row.proposedCheckOutAt)) : undefined,
      proposedStatus: row.proposedStatus ? proposedStatusCodes[String(row.proposedStatus) as keyof typeof proposedStatusCodes] : undefined,
    })), error: null }
  },
  createPunchRequest: async (request: { kind: 'missed-check-in' | 'missed-check-out'; workDate: string; requestedAt: string; notes: string }): Promise<ApiResult<void>> => {
    const payload: { kind: 'MISSED_CHECK_IN' | 'MISSED_CHECK_OUT'; workDate: string; requestedAt: string; notes: string } = { ...request, kind: request.kind === 'missed-check-in' ? 'MISSED_CHECK_IN' : 'MISSED_CHECK_OUT' }
    const result = await runMutation<{ employeeRequest?: { id: string } }, typeof payload>('CreateEmployeeRequest', payload)
    return result.error ? { data: null, error: result.error } : { data: undefined, error: null }
  },
  requestAttendanceCorrection: async (request: { employeeCode: string; workDate: string; checkInAt: string | null; checkOutAt: string | null; status: AttendanceStatus; notes: string }): Promise<ApiResult<void>> => {
    const payload = {
      ...request, proposedStatus: request.status.replace(/-/g, '_').toUpperCase(), proposedCheckInAt: request.checkInAt,
      proposedCheckOutAt: request.checkOutAt,
    }
    const result = await runMutation<{ employeeRequest?: { id: string } }, typeof payload>('CreateAttendanceCorrectionRequest', payload)
    return result.error ? { data: null, error: result.error } : { data: undefined, error: null }
  },
  review: async (id: string, outcome: 'APPROVE' | 'REJECT', decisionNote = ''): Promise<ApiResult<'pending' | 'approved' | 'rejected'>> => {
    const result = await runMutation<{ employee_request_reviewed?: boolean; status?: string }, { id: string; outcome: string; decisionNote: string }>('ReviewEmployeeRequest', { id, outcome, decisionNote })
    return result.error ? { data: null, error: result.error } : { data: String(result.data?.status).toLowerCase() as 'pending' | 'approved' | 'rejected', error: null }
  },
}

export const managerService = {
  grantManagerAccess: async (email: string, firebaseUid: string): Promise<ApiResult<void>> => {
    const result = await runMutation<{ manager_saved?: boolean }, { email: string; firebaseUid: string; enabled: boolean }>('SaveManagerAccess', { email, firebaseUid, enabled: true })
    return result.error ? { data: null, error: result.error } : { data: undefined, error: null }
  },
}

export const accessService = {
  getModerators: async (): Promise<ApiResult<import('../types').ModeratorAccess[]>> => {
    const result = await runQuery<RowCollection<{ firebaseUid: string; email: string; status: string; grantedAt: string }>, Record<string, never>>('ListModeratorAccess', {})
    if (result.error) return { data: null, error: result.error }
    return { data: asArray(result.data?.moderatorAccesses).map(item => ({
      id: item.firebaseUid, email: item.email, status: item.status === 'ACTIVE' ? 'active' : item.status === 'REVOKED' ? 'revoked' : 'pending', grantedAt: item.grantedAt,
    })), error: null }
  },
  grantModeratorAccess: async (moderatorEmail: string, moderatorUid: string): Promise<ApiResult<import('../types').ModeratorAccess>> => {
    if (!moderatorUid.trim() || !moderatorEmail.trim()) return { data: null, error: { code: 'MISSING_IDENTITY', message: 'أدخل البريد الإلكتروني ومعرّف حساب الدخول.' } }
    return changeModeratorAccess(moderatorEmail, moderatorUid, true)
  },
  revokeModeratorAccess: async (moderatorId: string): Promise<ApiResult<void>> => {
    const moderators = await accessService.getModerators()
    if (moderators.error) return { data: null, error: moderators.error }
    const target = moderators.data?.find(item => item.id === moderatorId)
    if (!target) return { data: null, error: { code: 'NOT_FOUND', message: 'لم يُعثر على حساب المشرف.' } }
    const result = await changeModeratorAccess(target.email, moderatorId, false)
    return result.error ? { data: null, error: result.error } : { data: undefined, error: null }
  },
}

async function changeModeratorAccess(email: string, uid: string, enabled: boolean): Promise<ApiResult<import('../types').ModeratorAccess>> {
  const normalizedEmail = email.trim().toLowerCase()
  const result = await runMutation<{ moderator?: { firebaseUid: string; email: string; status: string; grantedAt: string } }, { firebaseUid: string; email: string; enabled: boolean }>(
    'SaveModeratorAccess', { firebaseUid: uid, email: normalizedEmail, enabled },
  )
  if (result.error) return { data: null, error: result.error }
  return { data: {
    id: uid, email: normalizedEmail, status: enabled ? 'active' : 'revoked',
    grantedAt: result.data?.moderator?.grantedAt ?? new Date().toISOString(),
  }, error: null }
}

export const auditService = {
  getHistory: async (): Promise<ApiResult<AuditEntry[]>> => {
    const result = await runQuery<RowCollection<{
      id: string; actorUid: string; action: string; previousValue?: string | null; newValue?: string | null
      createdAt: string; targetEmployee?: { employeeCode: string; fullName: string } | null
    }>, Record<string, never>>('ListAdminLogs', {})
    if (result.error) return { data: null, error: result.error }
    return { data: asArray(result.data?.adminLogs).map(item => ({
      id: item.id,
      recordLabel: item.targetEmployee ? `${item.targetEmployee.fullName} · ${item.targetEmployee.employeeCode}` : item.action,
      changedAt: new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Cairo' }).format(new Date(item.createdAt)),
      summary: item.newValue ? `${item.action} · ${item.newValue}` : item.previousValue ? `${item.action} · ${item.previousValue}` : item.action,
    })), error: null }
  },
}

type MonthlyReportRow = { reportYear: number; reportMonth: number; generatedAt?: string | null }
export const monthlyReportService = {
  getSchedule: async (): Promise<ApiResult<import('../types').MonthlyReportSchedule>> => ({
    data: { enabled: false, cadence: 'monthly', generationWindow: 'after-month-close', recipientRole: 'moderator', formats: ['csv'] },
    error: null,
  }),
  updateSchedule: async (_schedule: import('../types').MonthlyReportSchedule): Promise<ApiResult<import('../types').MonthlyReportSchedule>> => ({
    data: null,
    error: { code: 'SCHEDULE_UNAVAILABLE_ON_SPARK', message: 'إنشاء التقارير المجدول يحتاج إلى خدمة خلفية مدفوعة. على الخطة المجانية يمكن للمالك والمشرف إنشاء التقرير وتنزيله من هذه الصفحة.' },
  }),
  listReports: async (): Promise<ApiResult<import('../types').MonthlyReportArchiveItem[]>> => {
    const result = await runQuery<RowCollection<MonthlyReportRow>, Record<string, never>>('ListMonthlyReports', {})
    if (result.error) return { data: null, error: result.error }
    return { data: asArray(result.data?.monthlyReports).map(item => ({
      id: `${item.reportYear}-${String(item.reportMonth).padStart(2, '0')}`,
      year: item.reportYear, month: item.reportMonth, generatedAt: item.generatedAt ?? '',
      formats: ['csv'],
    })), error: null }
  },
  getReport: attendanceService.getMonthlyAttendanceReport,
  archiveReport: async (year: number, month: number, recordCount: number): Promise<ApiResult<void>> => {
    const result = await runMutation<{ archived: boolean }, { year: number; month: number; recordCount: number }>('SaveMonthlyReportArchive', { year, month, recordCount })
    return result.error ? { data: null, error: result.error } : { data: undefined, error: null }
  },
  downloadReport: async (item: import('../types').MonthlyReportArchiveItem): Promise<ApiResult<string>> => {
    const report = await attendanceService.getMonthlyAttendanceReport(item.year, item.month)
    if (report.error || !report.data) return { data: null, error: report.error ?? { code: 'REPORT_EMPTY', message: 'تعذر إعداد التقرير لهذا الشهر.' } }
    const escape = (value: unknown) => '"' + String(value ?? '').replace(/"/g, '""') + '"'
    const lines = [
      ['الموظف', 'الرقم الوظيفي', 'التاريخ', 'الحضور', 'الانصراف', 'الحالة'],
      ...report.data.attendance.map(row => [row.employeeName, row.employeeId, row.date, row.checkIn ?? '', row.checkOut ?? '', row.status]),
    ].map(line => line.map(escape).join(',')).join('\r\n')
    return { data: URL.createObjectURL(new Blob(['\ufeff', lines], { type: 'text/csv;charset=utf-8' })), error: null }
  },
}
