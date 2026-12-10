import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query,
  serverTimestamp, setDoc, updateDoc, where, writeBatch,
  type DocumentData, type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import type { ApiResult } from './api'
import type { Attendance, AttendanceActionResult, Employee, SystemRole } from '../types'
import { firebaseAuth, firebaseDb, firebaseFunctions } from './firebase'

const fail = <T>(error: unknown): ApiResult<T> => {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : 'FIRESTORE_ERROR'
  const message = error instanceof Error ? error.message : 'تعذر إكمال العملية في Firestore.'
  const translated = code.includes('permission-denied')
    ? 'رفضت قواعد Firestore هذا الإجراء. تحقق من الدور وصلاحيات الحساب.'
    : code.includes('failed-precondition')
      ? 'يلزم إنشاء فهرس Firestore لهذا الاستعلام. راجع firestore.indexes.json.'
      : message
  return { data: null, error: { code, message: translated } }
}
const ok = <T>(data: T): ApiResult<T> => ({ data, error: null })
const currentUid = () => firebaseAuth?.currentUser?.uid ?? ''
const isoValue = (value: unknown): unknown => {
  if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') return value.toDate().toISOString()
  if (Array.isArray(value)) return value.map(isoValue)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, isoValue(item)]))
  return value
}
const row = (snapshot: QueryDocumentSnapshot<DocumentData>): DocumentData => ({ id: snapshot.id, ...isoValue(snapshot.data()) as DocumentData })
const withEmployee = async (data: DocumentData) => {
  if (!firebaseDb) return data
  const employeeUid = String(data.employeeFirebaseUid ?? '')
  if (!employeeUid) return { ...data, employee: null }
  const profile = await getDoc(doc(firebaseDb, 'employees', employeeUid))
  const employeeData = profile.data()
  return { ...data, employee: employeeData ? { employeeCode: employeeData.employeeCode, fullName: employeeData.fullName } : null }
}
async function queryRows(name: string, filters: ReturnType<typeof where>[], sort?: ReturnType<typeof orderBy>, max = 2000) {
  if (!firebaseDb) throw new Error('Firebase غير مهيأ. راجع متغيرات VITE_FIREBASE_ في Vercel وملف .env.local.')
  const constraints: import('firebase/firestore').QueryConstraint[] = [...filters]
  if (sort) constraints.push(sort)
  constraints.push(limit(max))
  const result = await getDocs(query(collection(firebaseDb, name), ...constraints))
  return result.docs.map(row)
}
async function addAudit(action: string, newValue?: string, previousValue?: string) {
  if (!firebaseDb || !currentUid()) return
  await addDoc(collection(firebaseDb, 'adminLogs'), { actorUid: currentUid(), action, newValue: newValue ?? null, previousValue: previousValue ?? null, createdAt: serverTimestamp() })
}
function vacationFields(variables: Record<string, unknown>) {
  return {
    vacationType: variables.vacationType,
    startDate: variables.startDate,
    endDate: variables.endDate,
    requestNote: variables.requestNote ?? null,
  }
}

export async function getFirestoreUserRole(uid: string, email?: string | null): Promise<{ role: SystemRole | null; employeeCode?: string }> {
  if (!firebaseDb) return { role: null }
  const result = await getDoc(doc(firebaseDb, 'userRoles', uid))
  const value = result.data()
  if (email && String(value?.email ?? '').toLowerCase() !== email.toLowerCase()) return { role: null }
  if (value?.status === 'REVOKED') return { role: null }
  const role = value?.role
  if (role === 'owner' || role === 'moderator' || role === 'employee') return { role, employeeCode: value?.employeeCode }
  return { role: null }
}

export async function runFirestoreQuery<TData, TVariables extends object>(operation: string, variables: TVariables): Promise<ApiResult<TData>> {
  try {
    if (!firebaseDb) throw new Error('Firestore غير مهيأ. فعّل Cloud Firestore في Firebase Console ثم أعد تشغيل التطبيق.')
    const vars = variables as Record<string, unknown>
    const uid = currentUid()
    let data: DocumentData
    switch (operation) {
      case 'GetMyEmployeeProfile': {
        const found = await getDocs(query(collection(firebaseDb, 'employees'), where('firebaseUid', '==', uid), limit(1)))
        data = { employees: found.docs.map(row) }; break
      }
      case 'GetMyAttendance': {
        const records = await queryRows('attendances', [where('employeeFirebaseUid', '==', uid)], orderBy('workDate', 'desc'), 500)
        data = { attendances: await Promise.all(records.map(withEmployee)) }; break
      }
      case 'GetMyVacations': {
        const records = await queryRows('vacations', [where('employeeFirebaseUid', '==', uid)], orderBy('createdAt', 'desc'), 200)
        data = { vacations: await Promise.all(records.map(withEmployee)) }; break
      }
      case 'ListEmployees':
        data = { employees: await queryRows('employees', [], orderBy('fullName', 'asc'), 500) }; break
      case 'ListAttendanceByRange': {
        const records = await queryRows('attendances', [where('workDate', '>=', vars.fromDate), where('workDate', '<=', vars.toDate)], orderBy('workDate', 'desc'))
        data = { attendances: await Promise.all(records.map(withEmployee)) }; break
      }
      case 'ListAttendanceForEmployeeByRange': {
        const records = await queryRows('attendances', [where('employeeFirebaseUid', '==', vars.employeeUid), where('workDate', '>=', vars.fromDate), where('workDate', '<=', vars.toDate)], orderBy('workDate', 'desc'))
        data = { attendances: await Promise.all(records.map(withEmployee)) }; break
      }
      case 'ListVacationRequests': {
        const records = await queryRows('vacations', [], orderBy('createdAt', 'desc'), 1000)
        data = { vacations: await Promise.all(records.map(withEmployee)) }; break
      }
      case 'ListOfficialHolidaysForRange':
        data = { officialHolidays: await queryRows('officialHolidays', [where('holidayDate', '>=', vars.fromDate), where('holidayDate', '<=', vars.toDate)], orderBy('holidayDate', 'asc'), 500) }; break
      case 'GetOfficialHolidayById': {
        const found = await getDoc(doc(firebaseDb, 'officialHolidays', String(vars.id)))
        data = { officialHolidays: found.exists() ? [{ id: found.id, ...isoValue(found.data()) as DocumentData }] : [] }; break
      }
      case 'GetActiveWorkLocation': {
        const found = await getDoc(doc(firebaseDb, 'workLocations', 'primary'))
        data = { workLocations: found.exists() && found.data().isActive ? [{ locationKey: 'primary', ...found.data() }] : [] }; break
      }
      case 'ListWeeklyHolidayRules':
        data = { weeklyHolidayRules: await queryRows('weeklyHolidayRules', [where('isEnabled', '==', true)], orderBy('weekday', 'asc'), 7) }; break
      case 'ListMonthlyReports':
        data = { monthlyReports: await queryRows('monthlyReports', [], orderBy('reportYear', 'desc'), 120) }; break
      case 'ListModeratorAccess': {
        const roles = await queryRows('userRoles', [], orderBy('email', 'asc'), 500)
        data = { moderatorAccesses: roles.filter(item => item.accessLevel === 'moderator').map(item => ({ firebaseUid: item.uid ?? item.id, email: item.email, status: item.status ?? 'ACTIVE', grantedAt: isoValue(item.grantedAt) })) }; break
      }
      case 'ListAdminLogs':
        data = { adminLogs: await queryRows('adminLogs', [], orderBy('createdAt', 'desc'), 500) }; break
      default: throw Object.assign(new Error(`استعلام Firestore غير معروف: ${operation}`), { code: 'OPERATION_NOT_FOUND' })
    }
    return ok(data as TData)
  } catch (error) { return fail<TData>(error) }
}

export async function runFirestoreMutation<TData, TVariables extends object>(operation: string, variables: TVariables): Promise<ApiResult<TData>> {
  try {
    if (!firebaseDb || !firebaseAuth?.currentUser) throw new Error('سجّل الدخول وفعّل Cloud Firestore لإجراء الحفظ.')
    const vars = variables as Record<string, unknown>
    let data: DocumentData = {}
    switch (operation) {
      case 'CreateVacationRequest':
      case 'CreateAdminVacationRequest': {
        const employeeUid = operation === 'CreateVacationRequest' ? currentUid() : String(vars.employeeUid)
        const employeeSnap = await getDoc(doc(firebaseDb, 'employees', employeeUid))
        if (!employeeSnap.exists()) throw Object.assign(new Error('ملف الموظف غير موجود أو غير مرتبط بحساب Firebase.'), { code: 'EMPLOYEE_PROFILE_MISSING' })
        const employee = employeeSnap.data()
        const created = await addDoc(collection(firebaseDb, 'vacations'), {
          employeeFirebaseUid: employeeUid, employeeCode: employee.employeeCode, employeeName: employee.fullName,
          ...vacationFields(vars), status: 'PENDING', totalWorkingDays: 0,
          createdAt: serverTimestamp(), createdByUid: currentUid(),
        })
        if (operation === 'CreateAdminVacationRequest') await addAudit('VACATION_CREATED_BY_ADMIN', String(vars.requestNote ?? ''))
        data = { vacation_insert: { id: created.id } }; break
      }
      case 'UpdateVacationRequest': {
        await updateDoc(doc(firebaseDb, 'vacations', String(vars.id)), { ...vacationFields(vars), updatedAt: serverTimestamp() })
        await addAudit('VACATION_UPDATED', String(vars.requestNote ?? ''))
        data = { vacation_update: { id: vars.id } }; break
      }
      case 'ApproveVacation':
      case 'RejectVacation': {
        const approved = operation === 'ApproveVacation'
        await updateDoc(doc(firebaseDb, 'vacations', String(vars.id)), { status: approved ? 'APPROVED' : 'REJECTED', decisionNote: vars.decisionNote ?? null, reviewedByUid: currentUid(), reviewedAt: serverTimestamp() })
        await addAudit(approved ? 'VACATION_APPROVED' : 'VACATION_REJECTED', String(vars.decisionNote ?? ''))
        data = { vacation_update: { id: vars.id } }; break
      }
      case 'CreateOfficialHoliday': {
        const created = await addDoc(collection(firebaseDb, 'officialHolidays'), { ...vars, confirmationStatus: vars.confirmationStatus ?? 'PENDING', createdByUid: currentUid(), createdAt: serverTimestamp() })
        await addAudit('HOLIDAY_CREATED', String(vars.holidayName ?? ''))
        data = { officialHoliday_insert: { id: created.id } }; break
      }
      case 'ConfirmOfficialHoliday':
        await updateDoc(doc(firebaseDb, 'officialHolidays', String(vars.id)), { confirmationStatus: 'CONFIRMED', updatedAt: serverTimestamp() })
        await addAudit('HOLIDAY_CONFIRMED', 'CONFIRMED')
        data = { officialHoliday_update: { id: vars.id } }; break
      case 'UpdateOfficialHoliday':
        await updateDoc(doc(firebaseDb, 'officialHolidays', String(vars.id)), { ...vars, updatedAt: serverTimestamp() })
        await addAudit('HOLIDAY_UPDATED', String(vars.holidayName ?? ''))
        data = { officialHoliday_update: { id: vars.id } }; break
      case 'DeleteOfficialHoliday': {
        const target = doc(firebaseDb, 'officialHolidays', String(vars.id))
        const existing = await getDoc(target)
        await deleteDoc(target)
        await addAudit('HOLIDAY_DELETED', undefined, String(existing.data()?.holidayName ?? vars.id))
        data = { officialHoliday_delete: { id: vars.id } }; break
      }
      case 'SaveWorkLocation':
        await setDoc(doc(firebaseDb, 'workLocations', 'primary'), { locationKey: 'primary', locationName: vars.locationName, latitude: vars.latitude, longitude: vars.longitude, radiusMeters: 600, isActive: true, updatedByUid: currentUid(), updatedAt: serverTimestamp() }, { merge: true })
        await addAudit('WORK_LOCATION_UPDATED', String(vars.locationName ?? ''))
        data = { workLocation_upsert: { locationKey: 'primary' } }; break
      case 'SaveWeeklyHolidayRules': {
        const days = Array.isArray(vars.weekdays) ? vars.weekdays.map(Number).filter(day => Number.isInteger(day) && day >= 0 && day <= 6) : []
        const labels = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
        const batch = writeBatch(firebaseDb)
        labels.forEach((label, weekday) => batch.set(doc(firebaseDb!, 'weeklyHolidayRules', String(weekday)), { weekday, label, isEnabled: days.includes(weekday), updatedAt: serverTimestamp() }, { merge: true }))
        await batch.commit()
        await addAudit('WEEKLY_HOLIDAY_RULES_UPDATED', days.map(day => labels[day]).join('، '))
        data = { weeklyHolidayRules_saved: true }; break
      }
      case 'UpdateAttendance': {
        const attendance = vars.attendance as Attendance
        const employee = (await getDocs(query(collection(firebaseDb, 'employees'), where('employeeCode', '==', attendance.employeeId), limit(1)))).docs[0]
        if (!employee) throw Object.assign(new Error('لم يُعثر على ملف الموظف.'), { code: 'EMPLOYEE_PROFILE_MISSING' })
        const id = `${employee.id}_${attendance.date}`
        await setDoc(doc(firebaseDb, 'attendances', id), attendanceFields(attendance, employee.id, employee.data()), { merge: true })
        await addAudit('ATTENDANCE_UPDATED', `${attendance.date} · ${attendance.status}`, attendance.id)
        data = { attendance_update: { id } }; break
      }
      default: throw Object.assign(new Error(`عملية Firestore غير معروفة: ${operation}`), { code: 'OPERATION_NOT_FOUND' })
    }
    return ok(data as TData)
  } catch (error) { return fail<TData>(error) }
}

function attendanceFields(attendance: Attendance, uid: string, employee: DocumentData) {
  const timestamp = (time?: string) => time ? new Date(`${attendance.date}T${time}:00`).toISOString() : null
  return {
    employeeFirebaseUid: uid, employeeCode: employee.employeeCode, employeeName: employee.fullName,
    employee: { employeeCode: employee.employeeCode, fullName: employee.fullName },
    workDate: attendance.date,
    checkInAt: timestamp(attendance.checkIn), checkOutAt: timestamp(attendance.checkOut),
    status: attendance.status.replace(/-/g, '_').toUpperCase(),
    locationCheckStatus: attendance.gpsVerified === true ? 'INSIDE' : attendance.gpsVerified === false ? 'OUTSIDE' : 'UNKNOWN',
    updatedByUid: currentUid(), updatedAt: serverTimestamp(),
  }
}

export async function saveEmployeeRecord(employee: Employee, existingCode?: string): Promise<ApiResult<Employee>> {
  try {
    if (!firebaseFunctions) throw new Error('Firebase Functions غير مهيأ.')
    const call = httpsCallable<{ employee: Employee; existingCode?: string }, Employee>(firebaseFunctions, 'saveEmployeeProfile')
    const result = await call({ employee, existingCode })
    return ok(result.data)
  } catch (error) { return fail<Employee>(error) }
}

export async function deleteEmployeeRecord(employeeCode: string): Promise<ApiResult<void>> {
  try {
    if (!firebaseFunctions) throw new Error('Firebase Functions غير مهيأ.')
    const call = httpsCallable<{ employeeCode: string }, { deleted: boolean }>(firebaseFunctions, 'deleteEmployeeProfile')
    await call({ employeeCode })
    return ok(undefined)
  } catch (error) { return fail<void>(error) }
}

export async function registerBrowserAttendance(action: 'check-in' | 'check-out', coordinates: { latitude: number; longitude: number }): Promise<ApiResult<AttendanceActionResult>> {
  try {
    if (!firebaseFunctions || !firebaseAuth?.currentUser) throw new Error('سجّل الدخول وفعّل Cloud Functions قبل تسجيل الحضور.')
    const call = httpsCallable<{ action: 'check-in' | 'check-out'; latitude: number; longitude: number }, AttendanceActionResult>(firebaseFunctions, 'registerAttendance')
    const result = await call({ action, latitude: coordinates.latitude, longitude: coordinates.longitude })
    return ok(result.data)
  } catch (error) { return fail<AttendanceActionResult>(error) }
}

export async function setUserRole(uid: string, email: string, role: 'moderator' | 'revoked'): Promise<ApiResult<void>> {
  try {
    if (!firebaseFunctions || !firebaseAuth?.currentUser) throw Object.assign(new Error('سجّل الدخول بحساب مالك النظام.'), { code: 'permission-denied' })
    const call = httpsCallable<{ uid: string; email: string; enabled: boolean }, { status: string }>(firebaseFunctions, 'setModeratorAccess')
    await call({ uid, email: email.trim().toLowerCase(), enabled: role === 'moderator' })
    return ok(undefined)
  } catch (error) { return fail<void>(error) }
}

export async function grantModerator(email: string, uid: string): Promise<ApiResult<{ id: string; email: string; status: 'active'; grantedAt: string }>> {
  const result = await setUserRole(uid, email, 'moderator')
  return result.error ? { data: null, error: result.error } : ok({ id: uid, email: email.trim().toLowerCase(), status: 'active', grantedAt: new Date().toISOString() })
}

export async function revokeModerator(uid: string): Promise<ApiResult<void>> {
  const role = firebaseDb ? await getDoc(doc(firebaseDb, 'userRoles', uid)) : null
  return setUserRole(uid, String(role?.data()?.email ?? ''), 'revoked')
}
