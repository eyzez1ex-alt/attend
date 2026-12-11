import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, setDoc, updateDoc, where,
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
  logs: 'adminLogs', reports: 'monthlyReports', locations: 'workLocations',
} as const

const now = () => new Date().toISOString()
const string = (value: unknown) => typeof value === 'string' ? value : ''
const normalizedEmail = (value: unknown) => string(value).trim().toLowerCase()
const error = (code: string, message: string) => Object.assign(new Error(message), { code })

function db() {
  if (!firebaseFirestore) throw error('FIREBASE_NOT_CONFIGURED', 'إعداد Firestore غير مكتمل. تحقق من إعدادات Firebase ثم أعد تشغيل التطبيق.')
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
  const moderator = await getDoc(doc(db(), tables.moderators, current.uid))
  const data = moderator.data()
  return moderator.exists() && data?.status === 'ACTIVE' && normalizedEmail(data?.email) === email
}

async function requireManager() {
  if (!(await isOwnerOrModerator())) throw error('permission-denied', 'هذا الإجراء متاح للمالك والمشرفين المصرح لهم فقط.')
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

async function checkGeofence(latitude: number, longitude: number) {
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    throw error('INVALID_COORDINATES', 'إحداثيات الموقع غير صالحة.')
  }
  const location = await getDoc(doc(db(), tables.locations, 'primary'))
  const center = location.data()
  if (!location.exists() || center?.isActive !== true || center?.radiusMeters !== 600 || typeof center?.latitude !== 'number' || typeof center?.longitude !== 'number') {
    throw error('WORK_LOCATION_NOT_CONFIGURED', 'لم يحدد المسؤول موقع العمل بنصف قطر ٦٠٠ متر بعد.')
  }
  if (distanceMeters(latitude, longitude, center.latitude, center.longitude) > 600) {
    throw error('OUTSIDE_GEOFENCE', 'موقعك خارج نطاق الحضور المسموح (٦٠٠ متر).')
  }
}

async function runRead<T>(operation: string, variables: Vars): Promise<T> {
  const current = user()
  switch (operation) {
    case 'ListEmployees':
      await requireManager()
      return { employees: await queryRows(tables.employees, [orderBy('fullName')]) } as T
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
      const location = await getDoc(doc(db(), tables.locations, 'primary'))
      return { workLocations: location.exists() && location.data()?.isActive === true ? [rowFrom(location)] : [] } as T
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
      await requireOwner()
      const employeeCode = string(variables.employeeCode)
      if (!/^\d{5}$/.test(employeeCode)) throw error('INVALID_EMPLOYEE_CODE', 'رقم الموظف يجب أن يتكون من خمسة أرقام.')
      const firebaseUid = string(variables.firebaseUid)
      if (firebaseUid) {
        const linkedAccount = await getDoc(doc(database, tables.employeeAccounts, firebaseUid))
        if (linkedAccount.exists() && linkedAccount.data().employeeCode !== employeeCode) throw error('already-exists', 'حساب Firebase هذا مرتبط بملف موظف آخر.')
      }
      const target = doc(database, tables.employees, employeeCode)
      if ((await getDoc(target)).exists()) throw error('already-exists', 'رقم الموظف مسجل بالفعل.')
      const employee: Row = { ...variables, employeeCode, email: normalizedEmail(variables.email), createdAt: now(), updatedAt: now() }
      await setDoc(target, employee)
      if (string(employee.firebaseUid)) await setDoc(doc(database, tables.employeeAccounts, string(employee.firebaseUid)), {
        employeeCode, email: employee.email, isActive: employee.isActive === true, updatedAt: now(),
      })
      await audit('إنشاء ملف موظف', '', employeeCode + ' · ' + string(employee.fullName), employee)
      return { employee } as T
    }
    case 'UpdateEmployee': {
      await requireManager()
      const code = string(variables.existingCode || variables.employeeCode)
      const target = doc(database, tables.employees, code)
      const before = await getDoc(target)
      if (!before.exists()) throw error('NOT_FOUND', 'لم يُعثر على ملف الموظف.')
      const employee: Row = { ...before.data(), ...variables, employeeCode: code, email: normalizedEmail(variables.email), updatedAt: now() }
      delete employee.existingCode
      const newUid = string(employee.firebaseUid)
      const oldUid = string(before.data().firebaseUid)
      const emailChanged = normalizedEmail(before.data().email) !== normalizedEmail(employee.email)
      if (oldUid !== newUid || emailChanged) await requireOwner()
      if (newUid) {
        const linkedAccount = await getDoc(doc(database, tables.employeeAccounts, newUid))
        if (linkedAccount.exists() && linkedAccount.data().employeeCode !== code) throw error('already-exists', 'حساب Firebase هذا مرتبط بملف موظف آخر.')
      }
      await setDoc(target, employee)
      if (oldUid && oldUid !== newUid) await deleteDoc(doc(database, tables.employeeAccounts, oldUid))
      if (newUid) await setDoc(doc(database, tables.employeeAccounts, newUid), { employeeCode: code, email: employee.email, isActive: employee.isActive === true, updatedAt: now() })
      await audit('تعديل ملف موظف', string(before.data().fullName), string(employee.fullName), employee)
      return { employee } as T
    }
    case 'DeleteEmployee': {
      await requireManager()
      const employee = await employeeByCode(string(variables.employeeCode))
      if (!employee) throw error('NOT_FOUND', 'لم يُعثر على ملف الموظف.')
      await deleteDoc(doc(database, tables.employees, string(variables.employeeCode)))
      if (string(employee.firebaseUid)) await deleteDoc(doc(database, tables.employeeAccounts, string(employee.firebaseUid)))
      await audit('حذف ملف موظف', string(employee.fullName), 'حُذف الملف مع بقاء سجلاته التاريخية للمشرفين', employee)
      return { deleted: 1 } as T
    }
    case 'ResetEmployeeDevice': {
      await requireManager()
      const employee = await employeeByCode(string(variables.employeeCode))
      if (!employee) throw error('NOT_FOUND', 'لم يُعثر على ملف الموظف.')
      const uid = string(employee.firebaseUid)
      if (uid) await deleteDoc(doc(database, tables.devices, uid))
      await updateDoc(doc(database, tables.employees, string(variables.employeeCode)), { deviceStatus: 'unassigned', updatedAt: now() })
      await audit('إعادة تعيين جهاز الموظف', string(employee.deviceStatus), 'unassigned', employee)
      return { reset: 1 } as T
    }
    case 'RegisterMyDevice': {
      const employee = await requireCurrentEmployee()
      const existing = await getDoc(doc(database, tables.devices, current.uid))
      const requestedKey = string(variables.deviceKey)
      if (!requestedKey) throw error('INVALID_DEVICE', 'تعذر إنشاء معرّف تثبيت لهذا المتصفح.')
      if (existing.exists() && existing.data().deviceKey !== requestedKey) {
        throw error('DEVICE_ALREADY_BOUND', 'هذا الحساب مرتبط بجهاز آخر. اطلب من المسؤول إعادة تعيين الجهاز أولاً.')
      }
      const device = {
        firebaseUid: current.uid, employeeCode: string(employee.employeeCode), deviceKey: requestedKey,
        label: string(variables.label).slice(0, 100), platform: string(variables.platform).slice(0, 40),
        status: 'ASSIGNED', lastSeenAt: now(),
      }
      await setDoc(doc(database, tables.devices, current.uid), device)
      await updateDoc(doc(database, tables.employees, string(employee.employeeCode)), { deviceStatus: 'assigned', updatedAt: now() })
      return { device } as T
    }
    case 'UpdateAttendance': {
      await requireManager()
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
      const latitude = Number(variables.latitude)
      const longitude = Number(variables.longitude)
      await checkGeofence(latitude, longitude)
      const cairoDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
      const id = string(employee.employeeCode) + '_' + cairoDate
      const target = doc(database, tables.attendance, id)
      const existing = await getDoc(target)
      const prior = existing.data() ?? {}
      if (operation === 'RegisterCheckIn') {
        if (prior.checkInAt) throw error('ALREADY_CHECKED_IN', 'تم تسجيل الحضور لهذا اليوم بالفعل.')
        const attendance = {
          employeeFirebaseUid: current.uid, employeeCode: string(employee.employeeCode), employeeName: string(employee.fullName),
          workDate: cairoDate, checkInAt: now(), checkOutAt: null, checkInLatitude: latitude, checkInLongitude: longitude,
          status: 'PRESENT', locationCheckStatus: 'INSIDE', createdAt: existing.exists() ? prior.createdAt ?? now() : now(), updatedAt: now(),
        }
        await setDoc(target, attendance)
        return { attendance } as T
      }
      if (!prior.checkInAt) throw error('CHECK_IN_REQUIRED', 'سجّل الحضور قبل تسجيل الانصراف.')
      if (prior.checkOutAt) throw error('ALREADY_CHECKED_OUT', 'تم تسجيل الانصراف لهذا اليوم بالفعل.')
      const attendance = { ...prior, checkOutAt: now(), checkOutLatitude: latitude, checkOutLongitude: longitude, updatedAt: now() }
      await updateDoc(target, { checkOutAt: attendance.checkOutAt, checkOutLatitude: latitude, checkOutLongitude: longitude, updatedAt: attendance.updatedAt })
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
        status: 'PENDING', requestNote: string(variables.requestNote), decisionNote: '',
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
      const existing = await getDoc(target)
      if (!existing.exists()) throw error('NOT_FOUND', 'لم يُعثر على طلب الإجازة.')
      const status = operation === 'ApproveVacation' ? 'APPROVED' : 'REJECTED'
      await updateDoc(target, { status, decisionNote: string(variables.decisionNote), reviewedByUid: current.uid, reviewedAt: now(), updatedAt: now() })
      await audit(operation === 'ApproveVacation' ? 'اعتماد طلب إجازة' : 'رفض طلب إجازة', string(existing.data().status), status, existing.data())
      return { vacation_update: true } as T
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
    case 'SaveWorkLocation': {
      await requireManager()
      const latitude = Number(variables.latitude)
      const longitude = Number(variables.longitude)
      if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180) throw error('INVALID_LOCATION', 'إحداثيات موقع العمل غير صالحة.')
      const location = { locationName: string(variables.locationName).trim(), latitude, longitude, radiusMeters: 600, isActive: true, updatedByUid: current.uid, updatedAt: now() }
      await setDoc(doc(database, tables.locations, 'primary'), location)
      await audit('تحديث موقع العمل', '', location.locationName + ' · ' + latitude + ', ' + longitude)
      return { workLocation_upsert: true } as T
    }
    case 'SaveModeratorAccess': {
      await requireOwner()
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
  const message = value instanceof Error ? value.message : 'تعذر حفظ البيانات في Firestore.'
  const messages: Record<string, string> = {
    'permission-denied': 'رفضت قواعد أمان Firestore هذا الإجراء. تحقق من تسجيل الدخول ودور الحساب.',
    'failed-precondition': 'FireStore يحتاج إلى فهرس إضافي لهذا الاستعلام. أنشئ الفهرس من رابط الخطأ الظاهر في وحدة التحكم.',
    'unavailable': 'خدمة Firestore غير متاحة الآن. تحقق من اتصال الإنترنت ثم أعد المحاولة.',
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
