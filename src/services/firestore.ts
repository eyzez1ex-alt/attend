import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, runTransaction, setDoc, updateDoc, where, writeBatch,
  type DocumentData, type QueryConstraint,
} from 'firebase/firestore'
import { MODERATOR_OWNER_EMAIL } from '../constants/access'
import { firebaseAuth, firebaseFirestore } from './firebase'
import type { ApiError, ApiResult } from './api'

type Vars = Record<string, unknown>
type Row = Record<string, unknown>
const tables = {
  employees: 'employees', devices: 'devices', attendance: 'attendances', vacations: 'vacations',
  employeeAccounts: 'employeeAccounts', holidays: 'officialHolidays', weekly: 'weeklyHolidayRules', moderators: 'moderators',
  logs: 'adminLogs', reports: 'monthlyReports', locations: 'workLocations', departments: 'departments',
  managers: 'managers', shifts: 'workShifts', requests: 'employeeRequests', deviceBindings: 'deviceInstallations',
} as const

const now = () => new Date().toISOString()
const string = (value: unknown) => typeof value === 'string' ? value : ''
const normalizedEmail = (value: unknown) => string(value).trim().toLowerCase()
const error = (code: string, message: string) => Object.assign(new Error(message), { code })

function db() {
  if (!firebaseFirestore) throw error('SERVICE_NOT_CONFIGURED', 'إعداد خدمة البيانات غير مكتمل. راجع إعدادات المشروع ثم أعد تشغيل التطبيق.')
  return firebaseFirestore
}

function user() {
  const current = firebaseAuth?.currentUser
  if (!current) throw error('AUTH_REQUIRED', 'سجّل الدخول أولاً.')
  return current
}

async function isOwnerOrModerator() {
  const current = user()
  const email = normalizedEmail(current.email)
  if (email === MODERATOR_OWNER_EMAIL) return true
  const manager = await getDoc(doc(db(), tables.managers, current.uid))
  if (manager.exists() && manager.data().status === 'ACTIVE' && normalizedEmail(manager.data().email) === email) return true
  const moderator = await getDoc(doc(db(), tables.moderators, current.uid))
  const data = moderator.data()
  return moderator.exists() && data?.status === 'ACTIVE' && normalizedEmail(data?.email) === email
}

async function requireManager() {
  if (!(await isOwnerOrModerator())) throw error('permission-denied', 'هذا الإجراء متاح للمالك والمشرفين المصرح لهم فقط.')
}

async function requireOwnerOrManager() {
  const current = user()
  if (normalizedEmail(current.email) === MODERATOR_OWNER_EMAIL) return
  const manager = await getDoc(doc(db(), tables.managers, current.uid))
  if (!manager.exists() || manager.data().status !== 'ACTIVE' || normalizedEmail(manager.data().email) !== normalizedEmail(current.email)) {
    throw error('permission-denied', 'هذا الإجراء متاح للمالك والمدير فقط.')
  }
}

async function isOwnerOrManager() {
  const current = user()
  if (normalizedEmail(current.email) === MODERATOR_OWNER_EMAIL) return true
  const manager = await getDoc(doc(db(), tables.managers, current.uid))
  return manager.exists() && manager.data().status === 'ACTIVE' && normalizedEmail(manager.data().email) === normalizedEmail(current.email)
}

async function requireOwner() {
  if (normalizedEmail(user().email) !== MODERATOR_OWNER_EMAIL) throw error('permission-denied', 'إضافة الموظفين وربط حساباتهم متاحان لمالك النظام فقط.')
}

function rowFrom(snapshot: { id: string; data: () => DocumentData }): Row {
  return { id: snapshot.id, ...snapshot.data() }
}

async function employeeForUid(uid: string): Promise<Row | null> {
  const account = await getDoc(doc(db(), tables.employeeAccounts, uid))
  if (!account.exists() || account.data().isActive !== true) return null
  const employee = await getDoc(doc(db(), tables.employees, string(account.data().employeeCode)))
  return employee.exists() ? rowFrom(employee) : null
}

async function employeeByCode(employeeCode: string): Promise<Row | null> {
  const found = await getDoc(doc(db(), tables.employees, employeeCode))
  return found.exists() ? rowFrom(found) : null
}

async function requireCurrentEmployee(): Promise<Row> {
  const current = user()
  const employee = await employeeForUid(current.uid)
  if (!employee || employee.isActive !== true || normalizedEmail(employee.email) !== normalizedEmail(current.email)) {
    throw error('EMPLOYEE_PROFILE_MISSING', 'لا يوجد ملف موظف نشط مرتبط بهذا الحساب والبريد الإلكتروني.')
  }
  return employee
}

async function requireRegisteredDevice(uid: string) {
  const device = await getDoc(doc(db(), tables.devices, uid))
  if (!device.exists() || device.data().status !== 'ASSIGNED' || typeof device.data().deviceKey !== 'string') {
    throw error('DEVICE_REQUIRED', 'سجّل هذا الجهاز أولاً قبل تسجيل الحضور أو الانصراف.')
  }
  const binding = await getDoc(doc(db(), tables.deviceBindings, string(device.data().deviceKey)))
  if (!binding.exists() || binding.data().firebaseUid !== uid) {
    throw error('DEVICE_NOT_BOUND', 'هذا الجهاز غير مرتبط بحسابك. اطلب من المدير إعادة تعيين الجهاز.')
  }
}

async function queryRows(name: string, constraints: QueryConstraint[] = []) {
  const result = await getDocs(query(collection(db(), name), ...constraints))
  return result.docs.map(rowFrom)
}

async function audit(action: string, previousValue = '', newValue = '', employee?: Row) {
  const actor = user()
  await addDoc(collection(db(), tables.logs), {
    actorUid: actor.uid, actorEmail: normalizedEmail(actor.email), action, previousValue, newValue,
    employeeCode: employee ? string(employee.employeeCode) : '', employeeName: employee ? string(employee.fullName) : '',
    createdAt: now(),
  })
}

function rangeConstraints(variables: Vars): QueryConstraint[] {
  const constraints: QueryConstraint[] = []
  const fromDate = string(variables.fromDate)
  const toDate = string(variables.toDate)
  if (fromDate) constraints.push(where('workDate', '>=', fromDate))
  if (toDate) constraints.push(where('workDate', '<=', toDate))
  return constraints
}

function distanceMeters(latitude: number, longitude: number, centerLatitude: number, centerLongitude: number) {
  const radians = (degrees: number) => degrees * Math.PI / 180
  const lat1 = radians(centerLatitude)
  const lat2 = radians(latitude)
  const latDelta = lat2 - lat1
  const lngDelta = radians(longitude - centerLongitude)
  const a = Math.sin(latDelta / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(lngDelta / 2) ** 2
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function cairoDate(offsetDays = 0) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  const [year, month, day] = today.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + offsetDays)).toISOString().slice(0, 10)
}
function cairoClock() {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date())
}
function minutesOfDay(value: string) {
  if (!/^\d{2}:\d{2}$/.test(value)) return null
  const [hour, minute] = value.split(':').map(Number)
  return Number.isInteger(hour) && Number.isInteger(minute) && hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59 ? hour * 60 + minute : null
}
function isWithinTimeWindow(current: number, opens: number | null, closes: number | null) {
  if (opens === null || closes === null) return true
  return opens <= closes ? current >= opens && current <= closes : current >= opens || current <= closes
}

async function checkGeofence(latitude: number, longitude: number, requiredLocationId = '') {
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    throw error('INVALID_COORDINATES', 'إحداثيات الموقع غير صالحة.')
  }
  let locations = await queryRows(tables.locations, [where('isActive', '==', true)])
  if (requiredLocationId) locations = locations.filter(location => location.id === requiredLocationId)
  if (!locations.length) throw error('WORK_LOCATION_NOT_CONFIGURED', 'لم يحدد المالك أو المدير مواقع العمل بعد.')
  const match = locations.find(location => typeof location.latitude === 'number' && typeof location.longitude === 'number'
    && Number(location.radiusMeters) >= 10 && Number(location.radiusMeters) <= 10000
    && distanceMeters(latitude, longitude, Number(location.latitude), Number(location.longitude)) <= Number(location.radiusMeters))
  if (!match) throw error('OUTSIDE_GEOFENCE', 'موقعك خارج جميع نطاقات تسجيل الحضور المسموح بها.')
  return match
}

async function runRead<T>(operation: string, variables: Vars): Promise<T> {
  const current = user()
  switch (operation) {
    case 'ListEmployees':
      await requireManager()
      return { employees: await queryRows(tables.employees, [orderBy('fullName')]) } as T
    case 'ListDepartments':
      await requireManager()
      return { departments: await queryRows(tables.departments, [orderBy('name')]) } as T
    case 'ListWorkShifts':
      await requireManager()
      return { workShifts: await queryRows(tables.shifts, [orderBy('name')]) } as T
    case 'ListEmployeeRequests':
      await requireManager()
      return { employeeRequests: await queryRows(tables.requests, [orderBy('createdAt', 'desc'), limit(500)]) } as T
    case 'GetMyEmployeeRequests':
      return { employeeRequests: await queryRows(tables.requests, [where('employeeFirebaseUid', '==', current.uid), orderBy('createdAt', 'desc'), limit(100)]) } as T
    case 'GetMyEmployeeProfile': {
      const employee = await employeeForUid(current.uid)
      return { employees: employee ? [employee] : [] } as T
    }
    case 'GetMyDevice': {
      const device = await getDoc(doc(db(), tables.devices, current.uid))
      return { devices: device.exists() ? [rowFrom(device)] : [] } as T
    }
    case 'GetMyAttendance':
      return { attendances: await queryRows(tables.attendance, [where('employeeFirebaseUid', '==', current.uid), orderBy('workDate', 'desc'), limit(500)]) } as T
    case 'ListAttendanceByRange':
      await requireManager()
      return { attendances: await queryRows(tables.attendance, [...rangeConstraints(variables), orderBy('workDate', 'desc'), limit(5000)]) } as T
    case 'ListAttendanceForEmployeeByRange':
      await requireManager()
      return { attendances: await queryRows(tables.attendance, [where('employeeCode', '==', string(variables.employeeCode)), ...rangeConstraints(variables), orderBy('workDate', 'desc'), limit(5000)]) } as T
    case 'GetMyVacations':
      return { vacations: await queryRows(tables.vacations, [where('employeeFirebaseUid', '==', current.uid), orderBy('createdAt', 'desc'), limit(500)]) } as T
    case 'ListVacationRequests':
      await requireManager()
      return { vacations: await queryRows(tables.vacations, [orderBy('createdAt', 'desc'), limit(5000)]) } as T
    case 'ListOfficialHolidaysForRange':
      return { officialHolidays: await queryRows(tables.holidays, [where('holidayDate', '>=', string(variables.fromDate)), where('holidayDate', '<=', string(variables.toDate)), orderBy('holidayDate')]) } as T
    case 'GetOfficialHolidayById': {
      const holiday = await getDoc(doc(db(), tables.holidays, string(variables.id)))
      return { officialHolidays: holiday.exists() ? [rowFrom(holiday)] : [] } as T
    }
    case 'GetActiveWorkLocation': {
      return { workLocations: await queryRows(tables.locations, [orderBy('locationName')]) } as T
    }
    case 'ListWeeklyHolidayRules':
      return { weeklyHolidayRules: await queryRows(tables.weekly, [where('isEnabled', '==', true), orderBy('weekday')]) } as T
    case 'ListModeratorAccess':
      await requireManager()
      return { moderatorAccesses: await queryRows(tables.moderators, [orderBy('grantedAt', 'desc')]) } as T
    case 'ListAdminLogs':
      await requireManager()
      return { adminLogs: await queryRows(tables.logs, [orderBy('createdAt', 'desc'), limit(200)]) } as T
    case 'ListMonthlyReports':
      await requireManager()
      return { monthlyReports: await queryRows(tables.reports, [orderBy('reportYear', 'desc'), orderBy('reportMonth', 'desc'), limit(60)]) } as T
    default:
      throw error('OPERATION_NOT_FOUND', 'عملية قراءة غير معروفة: ' + operation)
  }
}

async function runWrite<T>(operation: string, variables: Vars): Promise<T> {
  const current = user()
  const database = db()
  switch (operation) {
    case 'CreateEmployee': {
      await requireOwnerOrManager()
      const employeeCode = string(variables.employeeCode)
      if (!/^\d{5}$/.test(employeeCode)) throw error('INVALID_EMPLOYEE_CODE', 'رقم الموظف يجب أن يتكون من خمسة أرقام.')
      const firebaseUid = string(variables.firebaseUid)
      if (!firebaseUid || firebaseUid.length > 128) throw error('EMPLOYEE_UID_REQUIRED', 'أدخل UID صالحاً لحساب Firebase Authentication الموجود مسبقاً.')
      const target = doc(database, tables.employees, employeeCode)
      const accountRef = doc(database, tables.employeeAccounts, firebaseUid)
      const departmentId = string(variables.department)
      const departmentRef = departmentId ? doc(database, tables.departments, departmentId) : null
      const createdAt = now()
      const employee: Row = { ...variables, employeeCode, firebaseUid, email: normalizedEmail(variables.email), createdAt, updatedAt: createdAt }
      const auditRef = doc(collection(database, tables.logs))
      await runTransaction(database, async transaction => {
        const [existingEmployee, existingAccount, department] = await Promise.all([
          transaction.get(target),
          transaction.get(accountRef),
          departmentRef ? transaction.get(departmentRef) : Promise.resolve(null),
        ])
        if (existingEmployee.exists()) throw error('EMPLOYEE_CODE_TAKEN', 'رقم الموظف مستخدم بالفعل؛ يجري اختيار رقم آخر.')
        if (existingAccount.exists()) throw error('EMPLOYEE_UID_ALREADY_LINKED', 'حساب Firebase هذا مرتبط بالفعل بملف موظف آخر.')
        if (departmentRef && (!department?.exists() || department.data()?.isActive !== true)) {
          throw error('INVALID_DEPARTMENT', 'اختر قسماً نشطاً من قائمة الأقسام.')
        }
        transaction.set(target, employee)
        transaction.set(accountRef, { employeeCode, email: employee.email, isActive: employee.isActive === true, updatedAt: createdAt })
        transaction.set(auditRef, {
          actorUid: current.uid, actorEmail: normalizedEmail(current.email), action: 'إنشاء ملف موظف',
          previousValue: '', newValue: employeeCode + ' · ' + string(employee.fullName),
          employeeCode, employeeName: string(employee.fullName), createdAt,
        })
      })
      return { employee } as T
    }
    case 'UpdateEmployee': {
      await requireOwnerOrManager()
      const code = string(variables.existingCode || variables.employeeCode)
      const target = doc(database, tables.employees, code)
      const updatedAt = now()
      let savedEmployee: Row | null = null
      await runTransaction(database, async transaction => {
        const before = await transaction.get(target)
        if (!before.exists()) throw error('NOT_FOUND', 'لم يُعثر على ملف الموظف.')
        const previousEmployee = before.data()
        const employee: Row = { ...previousEmployee, ...variables, employeeCode: code, email: normalizedEmail(variables.email), updatedAt }
        delete employee.existingCode
        const newUid = string(employee.firebaseUid)
        const oldUid = string(previousEmployee.firebaseUid)
        const identityChanged = oldUid !== newUid || normalizedEmail(previousEmployee.email) !== normalizedEmail(employee.email)
        if (identityChanged && normalizedEmail(current.email) !== MODERATOR_OWNER_EMAIL) {
          throw error('permission-denied', 'ربط UID أو تغيير البريد الإلكتروني متاح لمالك النظام فقط.')
        }
        if (newUid && newUid.length > 128) throw error('INVALID_FIREBASE_UID', 'UID غير صالح.')
        const newAccountRef = newUid ? doc(database, tables.employeeAccounts, newUid) : null
        const oldAccountRef = oldUid && oldUid !== newUid ? doc(database, tables.employeeAccounts, oldUid) : null
        const [newAccount, oldAccount] = await Promise.all([
          newAccountRef ? transaction.get(newAccountRef) : Promise.resolve(null),
          oldAccountRef ? transaction.get(oldAccountRef) : Promise.resolve(null),
        ])
        if (newAccount?.exists() && newAccount.data().employeeCode !== code) {
          throw error('EMPLOYEE_UID_ALREADY_LINKED', 'حساب Firebase هذا مرتبط بالفعل بملف موظف آخر.')
        }
        transaction.set(target, employee)
        if (oldAccountRef && oldAccount?.exists()) transaction.delete(oldAccountRef)
        if (newAccountRef) transaction.set(newAccountRef, { employeeCode: code, email: employee.email, isActive: employee.isActive === true, updatedAt })
        savedEmployee = employee
      })
      const employee = savedEmployee ?? (await employeeByCode(code))
      if (!employee) throw error('NOT_FOUND', 'لم يُعثر على ملف الموظف بعد التحديث.')
      await audit('تعديل ملف موظف', '', string(employee.fullName), employee)
      return { employee } as T
    }
    case 'DeleteEmployee': {
      await requireOwnerOrManager()
      const employee = await employeeByCode(string(variables.employeeCode))
      if (!employee) throw error('NOT_FOUND', 'لم يُعثر على ملف الموظف.')
      await deleteDoc(doc(database, tables.employees, string(variables.employeeCode)))
      if (string(employee.firebaseUid)) await deleteDoc(doc(database, tables.employeeAccounts, string(employee.firebaseUid)))
      await audit('حذف ملف موظف', string(employee.fullName), 'حُذف الملف مع بقاء سجلاته التاريخية للمشرفين', employee)
      return { deleted: 1 } as T
    }
    case 'ResetEmployeeDevice': {
      await requireOwnerOrManager()
      const employee = await employeeByCode(string(variables.employeeCode))
      if (!employee) throw error('NOT_FOUND', 'لم يُعثر على ملف الموظف.')
      const uid = string(employee.firebaseUid)
      if (uid) {
        const deviceRef = doc(database, tables.devices, uid)
        const device = await getDoc(deviceRef)
        if (device.exists() && string(device.data().deviceKey)) await deleteDoc(doc(database, tables.deviceBindings, string(device.data().deviceKey)))
        await deleteDoc(deviceRef)
      }
      await updateDoc(doc(database, tables.employees, string(variables.employeeCode)), { deviceStatus: 'unassigned', updatedAt: now() })
      await audit('إعادة تعيين جهاز الموظف', string(employee.deviceStatus), 'unassigned', employee)
      return { reset: 1 } as T
    }
    case 'RegisterMyDevice': {
      const employee = await requireCurrentEmployee()
      const existing = await getDoc(doc(database, tables.devices, current.uid))
      const requestedKey = string(variables.deviceKey)
      if (!/^[A-Za-z0-9_-]{8,128}$/.test(requestedKey)) throw error('INVALID_DEVICE', 'تعذر إنشاء معرّف آمن لهذا الجهاز.')
      if (existing.exists() && existing.data().deviceKey !== requestedKey) {
        throw error('DEVICE_ALREADY_BOUND', 'هذا الحساب مرتبط بجهاز آخر. اطلب من المسؤول إعادة تعيين الجهاز أولاً.')
      }
      const device = {
        firebaseUid: current.uid, employeeCode: string(employee.employeeCode), deviceKey: requestedKey,
        label: string(variables.label).slice(0, 100), platform: string(variables.platform).slice(0, 40),
        status: 'ASSIGNED', lastSeenAt: now(),
      }
      const bindingRef = doc(database, tables.deviceBindings, requestedKey)
      await runTransaction(database, async transaction => {
        const binding = await transaction.get(bindingRef)
        if (binding.exists() && binding.data().firebaseUid !== current.uid) throw error('DEVICE_IN_USE', 'هذا الجهاز مسجل بالفعل لحساب آخر. تواصل مع المدير لإعادة تعيينه.')
        if (!binding.exists()) transaction.set(bindingRef, { firebaseUid: current.uid, employeeCode: string(employee.employeeCode), createdAt: now() })
        transaction.set(doc(database, tables.devices, current.uid), device)
        transaction.update(doc(database, tables.employees, string(employee.employeeCode)), { deviceStatus: 'assigned', updatedAt: now() })
      })
      return { device } as T
    }
    case 'UpdateAttendance': {
      await requireOwnerOrManager()
      const employee = await employeeByCode(string(variables.employeeCode))
      if (!employee) throw error('NOT_FOUND', 'لم يُعثر على الموظف المحدد.')
      const date = string(variables.workDate)
      const id = string(variables.employeeCode) + '_' + date
      const target = doc(database, tables.attendance, id)
      const previous = await getDoc(target)
      const attendance = {
        employeeFirebaseUid: string(employee.firebaseUid), employeeCode: string(employee.employeeCode),
        employeeName: string(employee.fullName), workDate: date,
        checkInAt: variables.checkInAt ?? null, checkOutAt: variables.checkOutAt ?? null,
        status: string(variables.status), locationCheckStatus: string(variables.locationCheckStatus),
        locationId: previous.data()?.locationId ?? '', checkOutLocationId: previous.data()?.checkOutLocationId ?? '',
        overtime: previous.data()?.overtime === true, arrivalClassification: previous.data()?.arrivalClassification ?? 'on-time',
        updatedByUid: current.uid, updatedAt: now(),
        ...(previous.exists() ? { createdAt: previous.data().createdAt } : { createdAt: now() }),
      }
      await setDoc(target, attendance)
      await audit('تعديل سجل حضور', previous.exists() ? string(previous.data().status) : 'سجل جديد', attendance.status + ' · ' + date, employee)
      return { attendance } as T
    }
    case 'RegisterCheckIn':
    case 'RegisterCheckOut': {
      const employee = await requireCurrentEmployee()
      await requireRegisteredDevice(current.uid)
      const latitude = Number(variables.latitude)
      const longitude = Number(variables.longitude)
      let workDate = cairoDate()
      let id = string(employee.employeeCode) + '_' + workDate
      let target = doc(database, tables.attendance, id)
      let existing = await getDoc(target)
      if (operation === 'RegisterCheckOut' && (!existing.exists() || !existing.data().checkInAt)) {
        const yesterday = cairoDate(-1)
        const overnightRef = doc(database, tables.attendance, string(employee.employeeCode) + '_' + yesterday)
        const overnight = await getDoc(overnightRef)
        if (overnight.exists() && overnight.data().checkInAt && !overnight.data().checkOutAt) { workDate = yesterday; id = overnightRef.id; target = overnightRef; existing = overnight }
      }
      const prior = existing.data() ?? {}
      if (operation === 'RegisterCheckIn') {
        if (prior.checkInAt) throw error('ALREADY_CHECKED_IN', 'تم تسجيل الحضور لهذا اليوم بالفعل.')
        const shiftId = string(employee.shiftId)
        let shift: DocumentData | undefined
        if (shiftId) { const foundShift = await getDoc(doc(database, tables.shifts, shiftId)); shift = foundShift.exists() ? foundShift.data() : undefined }
        const currentClock = cairoClock()
        if (shift?.isActive === true) {
          const currentMinute = minutesOfDay(currentClock) ?? 0
          const opens = minutesOfDay(string(shift.checkInOpensAt)); const closes = minutesOfDay(string(shift.checkInClosesAt))
          if (!isWithinTimeWindow(currentMinute, opens, closes)) throw error('OUTSIDE_CHECKIN_WINDOW', 'وقت تسجيل الحضور خارج نافذة الشيفت المحددة.')
        }
        const location = await checkGeofence(latitude, longitude)
        const weekday = new Date(`${workDate}T12:00:00Z`).getUTCDay()
        const isWeeklyOff = Array.isArray(employee.weeklyOffDays) && employee.weeklyOffDays.includes(weekday)
        const isMonthlyOff = Array.isArray(employee.monthlyOffDates) && employee.monthlyOffDates.includes(workDate)
        const startMinute = shift?.isActive === true ? minutesOfDay(string(shift.startTime)) : null
        const currentMinute = minutesOfDay(currentClock) ?? 0
        const arrivalClassification = startMinute === null ? 'on-time' : currentMinute < startMinute ? 'early' : currentMinute > startMinute ? 'late' : 'on-time'
        const attendance = {
          employeeFirebaseUid: current.uid, employeeCode: string(employee.employeeCode), employeeName: string(employee.fullName),
          locationId: string(location.id),
          workDate, checkInAt: now(), checkOutAt: null, checkInLatitude: latitude, checkInLongitude: longitude,
          status: arrivalClassification === 'late' ? 'LATE' : 'PRESENT', arrivalClassification, overtime: isWeeklyOff || isMonthlyOff,
          locationCheckStatus: 'INSIDE', createdAt: existing.exists() ? prior.createdAt ?? now() : now(), updatedAt: now(),
        }
        await setDoc(target, attendance)
        return { attendance } as T
      }
      if (!prior.checkInAt) throw error('CHECK_IN_REQUIRED', 'سجّل الحضور قبل تسجيل الانصراف.')
      if (prior.checkOutAt) throw error('ALREADY_CHECKED_OUT', 'تم تسجيل الانصراف لهذا اليوم بالفعل.')
      if (!string(prior.locationId)) throw error('CHECKIN_LOCATION_MISSING', 'لا يحتوي سجل الحضور على موقع محدد، لذلك لا يمكن اعتماد الانصراف من موقع آخر.')
      const location = await checkGeofence(latitude, longitude, string(prior.locationId))
      const shiftId = string(employee.shiftId)
      if (shiftId) {
        const foundShift = await getDoc(doc(database, tables.shifts, shiftId))
        if (foundShift.exists() && foundShift.data().isActive === true) {
          const currentMinute = minutesOfDay(cairoClock()) ?? 0
          const opens = minutesOfDay(string(foundShift.data().checkOutOpensAt)); const closes = minutesOfDay(string(foundShift.data().checkOutClosesAt))
          if (!isWithinTimeWindow(currentMinute, opens, closes)) throw error('OUTSIDE_CHECKOUT_WINDOW', 'وقت تسجيل الانصراف خارج نافذة الشيفت المحددة.')
        }
      }
      const attendance = { ...prior, checkOutLocationId: string(location.id), checkOutAt: now(), checkOutLatitude: latitude, checkOutLongitude: longitude, updatedAt: now() }
      await updateDoc(target, { checkOutLocationId: string(location.id), checkOutAt: attendance.checkOutAt, checkOutLatitude: latitude, checkOutLongitude: longitude, updatedAt: attendance.updatedAt })
      return { attendance } as T
    }
    case 'CreateVacationRequest':
    case 'CreateAdminVacationRequest': {
      const employee = operation === 'CreateVacationRequest' ? await requireCurrentEmployee() : null
      if (operation === 'CreateAdminVacationRequest') await requireManager()
      const targetEmployee = employee ?? await employeeByCode(string(variables.employeeCode))
      if (!targetEmployee) throw error('NOT_FOUND', 'لم يُعثر على الموظف المحدد.')
      const startDate = string(variables.startDate)
      const endDate = string(variables.endDate)
      if (!startDate || !endDate || endDate < startDate) throw error('INVALID_DATE_RANGE', 'أدخل نطاق تواريخ صحيحاً للإجازة.')
      const vacation = {
        employeeFirebaseUid: string(targetEmployee.firebaseUid), employeeCode: string(targetEmployee.employeeCode), employeeName: string(targetEmployee.fullName),
        vacationType: string(variables.vacationType), startDate, endDate, totalWorkingDays: 0,
        status: 'PENDING', approvalUids: [], requestNote: string(variables.requestNote), decisionNote: '',
        createdByUid: current.uid, createdAt: now(), updatedAt: now(),
      }
      const created = await addDoc(collection(database, tables.vacations), vacation)
      return { vacation: { id: created.id } } as T
    }
    case 'UpdateVacationRequest': {
      const target = doc(database, tables.vacations, string(variables.id))
      const found = await getDoc(target)
      if (!found.exists()) throw error('NOT_FOUND', 'لم يُعثر على طلب الإجازة.')
      const existing = found.data()
      const manager = await isOwnerOrModerator()
      if (!manager && (existing.employeeFirebaseUid !== current.uid || existing.status !== 'PENDING')) throw error('permission-denied', 'يمكن للموظف تعديل طلبه المعلق فقط.')
      const updated = { vacationType: string(variables.vacationType), startDate: string(variables.startDate), endDate: string(variables.endDate), requestNote: string(variables.requestNote), updatedAt: now() }
      if (updated.endDate < updated.startDate) throw error('INVALID_DATE_RANGE', 'تاريخ نهاية الإجازة يسبق بدايتها.')
      await updateDoc(target, updated)
      if (manager) await audit('تعديل طلب إجازة', string(existing.status), updated.startDate + ' — ' + updated.endDate)
      return { vacation_update: true } as T
    }
    case 'DeleteVacation': {
      const target = doc(database, tables.vacations, string(variables.id))
      const found = await getDoc(target)
      if (!found.exists()) throw error('NOT_FOUND', 'لم يُعثر على طلب الإجازة.')
      const existing = found.data()
      const manager = await isOwnerOrModerator()
      if (!manager && (existing.employeeFirebaseUid !== current.uid || existing.status !== 'PENDING')) throw error('permission-denied', 'يمكن حذف الطلب المعلق الخاص بك فقط.')
      await deleteDoc(target)
      if (manager) await audit('حذف طلب إجازة', string(existing.employeeName), string(existing.startDate) + ' — ' + string(existing.endDate))
      return { deleted: 1 } as T
    }
    case 'ApproveVacation':
    case 'RejectVacation': {
      await requireManager()
      const target = doc(database, tables.vacations, string(variables.id))
      const direct = await isOwnerOrManager()
      if (operation === 'RejectVacation' && !direct) throw error('MANAGER_REQUIRED', 'رفض الطلب يحتاج قرار المدير أو المالك.')
      let status = 'PENDING'
      await runTransaction(database, async transaction => {
        const existing = await transaction.get(target)
        if (!existing.exists() || existing.data().status !== 'PENDING') throw error('REQUEST_NOT_PENDING', 'الطلب لم يعد قيد المراجعة.')
        const previous = existing.data()
        const approvers: string[] = Array.isArray(previous.approvalUids) ? previous.approvalUids.map(String) : []
        if (operation === 'RejectVacation') status = 'REJECTED'
        else if (direct) status = 'APPROVED'
        else {
          if (approvers.includes(current.uid)) throw error('ALREADY_REVIEWED', 'سجلت موافقتك على الطلب بالفعل.')
          approvers.push(current.uid)
          status = approvers.length >= 2 ? 'APPROVED' : 'PENDING'
        }
        transaction.update(target, { status, approvalUids: direct ? [current.uid] : approvers, decisionNote: string(variables.decisionNote), reviewedByUid: current.uid, reviewedAt: status === 'PENDING' ? null : now(), updatedAt: now() })
      })
      await audit(operation === 'ApproveVacation' ? 'مراجعة طلب إجازة' : 'رفض طلب إجازة', '', status, {})
      return { vacation_update: true, status } as T
    }
    case 'CreateOfficialHoliday': {
      await requireManager()
      const holiday = {
        holidayName: string(variables.holidayName), holidayDate: string(variables.holidayDate), category: string(variables.category),
        announcementSource: string(variables.announcementSource), sourceUrl: string(variables.sourceUrl),
        confirmationStatus: string(variables.confirmationStatus), notes: string(variables.notes), createdByUid: current.uid, createdAt: now(), updatedAt: now(),
      }
      const created = await addDoc(collection(database, tables.holidays), holiday)
      await audit('إضافة عطلة رسمية', '', holiday.holidayName + ' · ' + holiday.holidayDate)
      return { officialHoliday: { id: created.id } } as T
    }
    case 'UpdateOfficialHoliday': {
      await requireManager()
      const target = doc(database, tables.holidays, string(variables.id))
      const found = await getDoc(target)
      if (!found.exists()) throw error('NOT_FOUND', 'لم يُعثر على العطلة.')
      const holiday = {
        holidayName: string(variables.holidayName), holidayDate: string(variables.holidayDate), category: string(variables.category),
        announcementSource: string(variables.announcementSource), sourceUrl: string(variables.sourceUrl),
        confirmationStatus: string(variables.confirmationStatus), notes: string(variables.notes), updatedAt: now(),
      }
      await updateDoc(target, holiday)
      await audit('تعديل عطلة رسمية', string(found.data().holidayName), holiday.holidayName + ' · ' + holiday.holidayDate)
      return { officialHoliday_update: true } as T
    }
    case 'DeleteOfficialHoliday': {
      await requireManager()
      const target = doc(database, tables.holidays, string(variables.id))
      const found = await getDoc(target)
      if (!found.exists()) throw error('NOT_FOUND', 'لم يُعثر على العطلة.')
      await deleteDoc(target)
      await audit('حذف عطلة رسمية', string(found.data().holidayName), string(found.data().holidayDate))
      return { officialHoliday_delete: true } as T
    }
    case 'SaveWeeklyHolidayRules': {
      await requireManager()
      const days = Array.isArray(variables.weekdays) ? variables.weekdays.map(Number) : []
      if (days.some(day => !Number.isInteger(day) || day < 0 || day > 6)) throw error('INVALID_WEEKDAY', 'يوم العطلة الأسبوعية غير صالح.')
      const names = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
      const existing = await queryRows(tables.weekly)
      for (const item of existing) await deleteDoc(doc(database, tables.weekly, string(item.id)))
      for (const weekday of [...new Set(days)]) {
        await setDoc(doc(database, tables.weekly, String(weekday)), { weekday, label: names[weekday], isEnabled: true, updatedAt: now(), updatedByUid: current.uid })
      }
      await audit('تحديث أيام العطلة الأسبوعية', '', [...new Set(days)].map(day => names[day]).join('، '))
      return { weeklyHolidayRules_saved: true } as T
    }
    case 'SaveEmployeeSchedule': {
      await requireOwnerOrManager()
      const code = string(variables.employeeCode)
      const weeklyOffDays = Array.isArray(variables.weeklyOffDays) ? [...new Set(variables.weeklyOffDays.map(Number))] : []
      const monthlyOffDates = Array.isArray(variables.monthlyOffDates) ? [...new Set(variables.monthlyOffDates.map(String))] : []
      if (weeklyOffDays.some(day => !Number.isInteger(day) || day < 0 || day > 6) || monthlyOffDates.some(day => !/^\d{4}-\d{2}-\d{2}$/.test(day))) throw error('INVALID_SCHEDULE', 'أيام الراحة المحددة غير صالحة.')
      await updateDoc(doc(database, tables.employees, code), { weeklyOffDays, monthlyOffDates, shiftId: string(variables.shiftId), updatedAt: now() })
      await audit('تحديث جدول الموظف', '', weeklyOffDays.join(',') + ' · ' + monthlyOffDates.join(','))
      return { employee_schedule_saved: true } as T
    }
    case 'SaveDepartment': {
      await requireOwner()
      const id = string(variables.id).trim()
      const name = string(variables.name).trim()
      if (!id || name.length < 2 || name.length > 80) throw error('INVALID_DEPARTMENT', 'اكتب اسماً صالحاً للقسم.')
      await setDoc(doc(database, tables.departments, id), { name, isActive: variables.active !== false, updatedByUid: current.uid, updatedAt: now(), createdAt: string(variables.createdAt) || now() }, { merge: true })
      return { department_saved: true } as T
    }
    case 'DeleteDepartment': {
      await requireOwner()
      const id = string(variables.id).trim()
      if (!id) throw error('INVALID_DEPARTMENT', 'اختر قسماً صالحاً للحذف.')
      const departmentRef = doc(database, tables.departments, id)
      const department = await getDoc(departmentRef)
      if (!department.exists()) throw error('NOT_FOUND', 'لم يُعثر على القسم المطلوب.')
      const assignedEmployees = await queryRows(tables.employees, [where('department', '==', id)])
      for (let offset = 0; offset < assignedEmployees.length; offset += 450) {
        const batch = writeBatch(database)
        for (const employee of assignedEmployees.slice(offset, offset + 450)) {
          batch.update(doc(database, tables.employees, string(employee.employeeCode ?? employee.id)), { department: '', updatedAt: now() })
        }
        await batch.commit()
      }
      await deleteDoc(departmentRef)
      await audit('حذف قسم', string(department.data()?.name), `أُزيل القسم وأُلغي إسناد ${assignedEmployees.length} موظفاً`)
      return { department_deleted: true } as T
    }
    case 'SaveWorkShift': {
      await requireOwnerOrManager()
      const id = string(variables.id)
      const shiftName = string(variables.name)
      if (!['morning', 'evening', 'night'].includes(shiftName)) throw error('INVALID_SHIFT', 'نوع الشيفت غير صالح.')
      const timeFields = ['startTime', 'checkInOpensAt', 'checkInClosesAt', 'checkOutOpensAt', 'checkOutClosesAt']
      const values = Object.fromEntries(timeFields.map(key => [key, string(variables[key])]))
      if (Object.values(values).some(value => value && !/^\d{2}:\d{2}$/.test(value))) throw error('INVALID_SHIFT_TIME', 'استخدم تنسيق الساعة والدقيقة للشيفت.')
      if (variables.active === true && timeFields.some(key => !string(variables[key]))) throw error('SHIFT_WINDOWS_REQUIRED', 'الشيفت المفعّل يحتاج وقت بداية ونوافذ تسجيل الحضور والانصراف كاملة.')
      await setDoc(doc(database, tables.shifts, id), { name: shiftName, ...values, isActive: variables.active === true, updatedByUid: current.uid, updatedAt: now() })
      return { work_shift_saved: true } as T
    }
    case 'CreateEmployeeRequest': {
      const employee = await requireCurrentEmployee()
      const kind = string(variables.kind)
      const workDate = string(variables.workDate)
      const requestedAt = string(variables.requestedAt)
      if (!['MISSED_CHECK_IN', 'MISSED_CHECK_OUT'].includes(kind) || !/^\d{4}-\d{2}-\d{2}$/.test(workDate) || !requestedAt) throw error('INVALID_ATTENDANCE_REQUEST', 'بيانات طلب الحضور أو الانصراف غير مكتملة.')
      const created = await addDoc(collection(database, tables.requests), {
        employeeFirebaseUid: current.uid, employeeCode: string(employee.employeeCode), employeeName: string(employee.fullName),
        requestType: kind, workDate, requestedAt, requestNote: string(variables.notes).slice(0, 1000), status: 'PENDING',
        approvalUids: [], approvedByManager: false, createdByUid: current.uid, attendanceId: string(employee.employeeCode) + '_' + workDate,
        createdAt: now(), updatedAt: now(),
      })
      return { employeeRequest: { id: created.id } } as T
    }
    case 'CreateAttendanceCorrectionRequest': {
      const moderator = await getDoc(doc(database, tables.moderators, current.uid))
      if (!moderator.exists() || moderator.data().status !== 'ACTIVE' || normalizedEmail(moderator.data().email) !== normalizedEmail(current.email)) {
        throw error('MODERATOR_REQUIRED', 'إرسال تعديل الحضور بهذه الطريقة متاح للمشرفين فقط.')
      }
      const employee = await employeeByCode(string(variables.employeeCode))
      const workDate = string(variables.workDate)
      const status = string(variables.proposedStatus)
      const checkInAt = variables.proposedCheckInAt === null ? null : string(variables.proposedCheckInAt)
      const checkOutAt = variables.proposedCheckOutAt === null ? null : string(variables.proposedCheckOutAt)
      const validStatuses = ['PRESENT', 'LATE', 'ABSENT', 'ON_LEAVE', 'OFFICIAL_HOLIDAY', 'WEEKLY_HOLIDAY']
      if (!employee || employee.isActive !== true || !/^\d{4}-\d{2}-\d{2}$/.test(workDate) || !validStatuses.includes(status)
        || ((status === 'PRESENT' || status === 'LATE') && (!checkInAt || !checkOutAt))) {
        throw error('INVALID_ATTENDANCE_CORRECTION', 'بيانات تعديل سجل الحضور غير مكتملة أو غير صالحة.')
      }
      const created = await addDoc(collection(database, tables.requests), {
        employeeFirebaseUid: string(employee.firebaseUid), employeeCode: string(employee.employeeCode), employeeName: string(employee.fullName),
        requestType: 'ATTENDANCE_CORRECTION', workDate, requestedAt: now(), requestNote: string(variables.notes).slice(0, 1000), status: 'PENDING',
        approvalUids: [current.uid], approvedByManager: false, createdByUid: current.uid,
        proposedCheckInAt: checkInAt, proposedCheckOutAt: checkOutAt, proposedStatus: status,
        attendanceId: string(employee.employeeCode) + '_' + workDate, createdAt: now(), updatedAt: now(),
      })
      await audit('إرسال تعديل حضور للمراجعة', '', string(employee.employeeCode) + ' · ' + workDate, employee)
      return { employeeRequest: { id: created.id } } as T
    }
    case 'ReviewEmployeeRequest': {
      const direct = await isOwnerOrManager()
      if (!direct && !(await isOwnerOrModerator())) throw error('permission-denied', 'مراجعة الطلبات متاحة للمدير أو المشرفين.')
      const target = doc(database, tables.requests, string(variables.id))
      const outcome = string(variables.outcome)
      if (!['APPROVE', 'REJECT'].includes(outcome)) throw error('INVALID_DECISION', 'اختر قراراً صالحاً.')
      if (!direct && outcome === 'REJECT') throw error('MANAGER_REQUIRED', 'رفض الطلب يحتاج قرار المدير أو المالك.')
      let resultingStatus = 'PENDING'
      await runTransaction(database, async transaction => {
        const found = await transaction.get(target)
        if (!found.exists() || found.data().status !== 'PENDING') throw error('REQUEST_NOT_PENDING', 'الطلب لم يعد قيد المراجعة.')
        const before = found.data()
        const approvals = Array.isArray(before.approvalUids) ? before.approvalUids.map(String) : []
        if (direct) resultingStatus = outcome === 'APPROVE' ? 'APPROVED' : 'REJECTED'
        else {
          if (approvals.includes(current.uid)) throw error('ALREADY_REVIEWED', 'سجلت موافقتك على هذا الطلب بالفعل.')
          approvals.push(current.uid)
          resultingStatus = approvals.length >= 2 ? 'APPROVED' : 'PENDING'
        }
        const approvalUids = direct ? [current.uid] : approvals
        const update = { approvalUids, status: resultingStatus, approvedByManager: direct, reviewedByUid: current.uid,
          decisionNote: string(variables.decisionNote).slice(0, 500), updatedAt: now(), reviewedAt: resultingStatus === 'PENDING' ? null : now() }
        let attendanceRef: ReturnType<typeof doc> | null = null
        let attendanceData: Row | null = null
        if (resultingStatus === 'APPROVED') {
          const attendanceId = string(before.employeeCode) + '_' + string(before.workDate)
          attendanceRef = doc(database, tables.attendance, attendanceId)
          const oldAttendance = await transaction.get(attendanceRef)
          attendanceData = oldAttendance.data() ?? {
            employeeFirebaseUid: string(before.employeeFirebaseUid), employeeCode: string(before.employeeCode), employeeName: string(before.employeeName),
            workDate: string(before.workDate), checkInAt: null, checkOutAt: null, status: 'PRESENT', locationCheckStatus: 'UNKNOWN', createdAt: now(),
          }
          const timestamp = new Date(string(before.requestedAt)).toISOString()
          if (before.requestType === 'MISSED_CHECK_IN') {
            if (attendanceData.checkInAt) throw error('PUNCH_ALREADY_EXISTS', 'يوجد تسجيل حضور لهذا اليوم بالفعل.')
            attendanceData.checkInAt = timestamp
            attendanceData.status = 'PRESENT'
          } else if (before.requestType === 'MISSED_CHECK_OUT') {
            if (!attendanceData.checkInAt || attendanceData.checkOutAt) throw error('CHECK_OUT_NOT_ALLOWED', 'يجب وجود حضور مسجل وألا يكون الانصراف مسجلاً مسبقاً.')
            attendanceData.checkOutAt = timestamp
          } else if (before.requestType === 'ATTENDANCE_CORRECTION') {
            attendanceData.checkInAt = before.proposedCheckInAt ?? null
            attendanceData.checkOutAt = before.proposedCheckOutAt ?? null
            attendanceData.status = string(before.proposedStatus)
            // An administrator correction cannot claim GPS verification.
            attendanceData.locationCheckStatus = 'UNKNOWN'
            attendanceData.locationId = ''
            attendanceData.checkOutLocationId = ''
            attendanceData.overtime = false
          }
          attendanceData.updatedByUid = current.uid
          attendanceData.updatedAt = now()
          attendanceData.approvalRequestId = target.id
          attendanceData.overtime = false
          transaction.set(attendanceRef, attendanceData)
        }
        transaction.update(target, update)
      })
      await audit('مراجعة طلب تسجيل حضور/انصراف', '', resultingStatus + ' · ' + string(variables.id))
      return { employee_request_reviewed: true, status: resultingStatus } as T
    }
    case 'SaveManagerAccess': {
      await requireOwner()
      const uid = string(variables.firebaseUid).trim()
      const email = normalizedEmail(variables.email)
      if (!uid || !email || email === MODERATOR_OWNER_EMAIL) throw error('INVALID_MANAGER', 'أدخل حساب مدير موجوداً وغير حساب المالك.')
      const target = doc(database, tables.managers, uid)
      await setDoc(target, { firebaseUid: uid, email, status: variables.enabled ? 'ACTIVE' : 'REVOKED', grantedByUid: current.uid, updatedAt: now() }, { merge: true })
      return { manager_saved: true } as T
    }
    case 'SaveWorkLocation': {
      await requireOwnerOrManager()
      const latitude = Number(variables.latitude)
      const longitude = Number(variables.longitude)
      const radiusMeters = Number(variables.radiusMeters)
      if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180 || !Number.isInteger(radiusMeters) || radiusMeters < 10 || radiusMeters > 10000) throw error('INVALID_LOCATION', 'أدخل إحداثيات صحيحة ونصف قطر بين ١٠ و١٠٠٠٠ متر.')
      const locationId = string(variables.id).trim() || doc(collection(database, tables.locations)).id
      const location = { locationName: string(variables.locationName).trim(), latitude, longitude, radiusMeters, isActive: variables.isActive !== false, updatedByUid: current.uid, updatedAt: now() }
      await setDoc(doc(database, tables.locations, locationId), location, { merge: true })
      await audit('تحديث موقع العمل', '', location.locationName + ' · ' + latitude + ', ' + longitude + ' · ' + radiusMeters + 'm')
      return { workLocation_upsert: { id: locationId } } as T
    }
    case 'DeleteWorkLocation': {
      await requireOwnerOrManager()
      const id = string(variables.id)
      if (!id) throw error('INVALID_LOCATION', 'اختر موقعاً صالحاً للحذف.')
      await deleteDoc(doc(database, tables.locations, id))
      return { workLocation_deleted: true } as T
    }
    case 'SaveModeratorAccess': {
      await requireOwnerOrManager()
      const uid = string(variables.firebaseUid).trim()
      const email = normalizedEmail(variables.email)
      if (!uid || !email || email === MODERATOR_OWNER_EMAIL) throw error('INVALID_MODERATOR', 'أدخل حساب مشرف صحيحاً غير حساب المالك.')
      const target = doc(database, tables.moderators, uid)
      const before = await getDoc(target)
      const moderator = {
        firebaseUid: uid, email, status: variables.enabled ? 'ACTIVE' : 'REVOKED',
        grantedByUid: current.uid, grantedAt: variables.enabled ? (before.data()?.grantedAt ?? now()) : (before.data()?.grantedAt ?? now()),
        updatedAt: now(),
      }
      await setDoc(target, moderator)
      await audit(variables.enabled ? 'منح صلاحية مشرف' : 'سحب صلاحية مشرف', string(before.data()?.status), moderator.status)
      return { moderator } as T
    }
    case 'SaveMonthlyReportArchive': {
      await requireManager()
      const year = Number(variables.year)
      const month = Number(variables.month)
      const recordCount = Number(variables.recordCount)
      if (!Number.isInteger(year) || year < 2020 || year > 2100 || !Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(recordCount) || recordCount < 0) {
        throw error('INVALID_REPORT', 'بيانات التقرير الشهري غير صالحة.')
      }
      const id = String(year) + '-' + String(month).padStart(2, '0')
      await setDoc(doc(database, tables.reports, id), { reportYear: year, reportMonth: month, generatedAt: now(), generatedByUid: current.uid, recordCount })
      return { archived: true } as T
    }
    default:
      throw error('OPERATION_NOT_FOUND', 'عملية كتابة غير معروفة: ' + operation)
  }
}

function toApiError(value: unknown): ApiError {
  const code = value && typeof value === 'object' && 'code' in value ? String(value.code) : 'FIRESTORE_ERROR'
  const message = value instanceof Error ? value.message : 'تعذر حفظ البيانات.'
  const messages: Record<string, string> = {
    'permission-denied': 'ليست لديك صلاحية لهذا الإجراء. تحقق من دور الحساب أو تواصل مع المالك.',
    'failed-precondition': 'تعذر تنفيذ طلب البيانات. راجع إعدادات الخدمة أو تواصل مع المالك.',
    'unavailable': 'خدمة البيانات غير متاحة الآن. تحقق من اتصال الإنترنت ثم أعد المحاولة.',
  }
  return { code, message: messages[code] ?? message }
}

export async function runQuery<TData, TVariables extends object>(operation: string, variables: TVariables): Promise<ApiResult<TData>> {
  try { return { data: await runRead<TData>(operation, variables as Vars), error: null } }
  catch (reason) { return { data: null, error: toApiError(reason) } }
}

export async function runMutation<TData, TVariables extends object>(operation: string, variables: TVariables): Promise<ApiResult<TData>> {
  try { return { data: await runWrite<TData>(operation, variables as Vars), error: null } }
  catch (reason) { return { data: null, error: toApiError(reason) } }
}
