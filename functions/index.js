const { initializeApp } = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')
const { FieldValue, Timestamp, getFirestore } = require('firebase-admin/firestore')
const { getStorage } = require('firebase-admin/storage')
const { setGlobalOptions } = require('firebase-functions/v2')
const { HttpsError, onCall } = require('firebase-functions/v2/https')
const { onSchedule } = require('firebase-functions/v2/scheduler')

initializeApp()
setGlobalOptions({ region: 'us-central1', maxInstances: 5 })

const db = getFirestore()
const OWNER_EMAIL = 'yusufgibrel3@gmail.com'
const GEOFENCE_RADIUS_METERS = 600
const EARTH_RADIUS_METERS = 6371000

function isVerified(request) {
  return Boolean(request.auth && request.auth.token.email_verified === true && request.auth.token.email)
}

async function roleFor(uid) {
  const snapshot = await db.collection('userRoles').doc(uid).get()
  return snapshot.exists ? snapshot.data() : null
}

async function requireEmployee(request) {
  if (!isVerified(request)) throw new HttpsError('unauthenticated', 'تحقق من بريد الحساب أولاً.')
  const email = String(request.auth.token.email).toLowerCase()
  const role = await roleFor(request.auth.uid)
  if (!role || role.role !== 'employee' || role.status !== 'ACTIVE' || String(role.email).toLowerCase() !== email) {
    throw new HttpsError('permission-denied', 'الحساب ليس موظفاً نشطاً مسجلاً في النظام.')
  }
  return role
}

async function requireManager(request) {
  if (!isVerified(request)) throw new HttpsError('unauthenticated', 'تحقق من بريد الحساب أولاً.')
  const email = String(request.auth.token.email).toLowerCase()
  if (email === OWNER_EMAIL) return { uid: request.auth.uid, email, role: 'owner' }
  const role = await roleFor(request.auth.uid)
  if (!role || role.role !== 'moderator' || role.status !== 'ACTIVE' || String(role.email).toLowerCase() !== email) {
    throw new HttpsError('permission-denied', 'هذه العملية متاحة للمالك أو للمشرفين النشطين فقط.')
  }
  return { uid: request.auth.uid, email, role: 'moderator' }
}

function cairoDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date)
  const value = Object.fromEntries(parts.map(part => [part.type, part.value]))
  return `${value.year}-${value.month}-${value.day}`
}

function cairoTime(date) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(date)
}

function distanceMeters(pointA, pointB) {
  const radians = degrees => degrees * Math.PI / 180
  const lat1 = radians(pointA.latitude)
  const lat2 = radians(pointB.latitude)
  const deltaLat = lat2 - lat1
  const deltaLng = radians(pointB.longitude - pointA.longitude)
  const a = Math.sin(deltaLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2
  return EARTH_RADIUS_METERS * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

exports.saveEmployeeProfile = onCall(async request => {
  const manager = await requireManager(request)
  const input = request.data?.employee ?? {}
  const employeeCode = String(input.id ?? '').trim()
  const fullName = String(input.name ?? '').trim()
  const email = String(input.email ?? '').trim().toLowerCase()
  const department = String(input.department ?? '').trim()
  const isActive = input.active === true
  const deviceStatus = ['assigned', 'unassigned', 'unknown'].includes(input.device) ? input.device : 'unknown'
  const requestedUid = String(input.accountUid ?? '').trim()
  const oldCode = String(request.data?.existingCode ?? '').trim()
  if (!/^\d{5}$/.test(employeeCode)) throw new HttpsError('invalid-argument', 'رقم الموظف يجب أن يتكون من خمسة أرقام.')
  if (fullName.length < 2) throw new HttpsError('invalid-argument', 'أدخل الاسم الكامل للموظف.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpsError('invalid-argument', 'أدخل بريداً إلكترونياً صالحاً للموظف.')

  const existingResult = oldCode ? await db.collection('employees').where('employeeCode', '==', oldCode).limit(2).get() : null
  const existing = existingResult?.docs[0]
  if (!existing && oldCode) throw new HttpsError('not-found', 'لم يُعثر على ملف الموظف المراد تعديله.')
  const duplicates = await db.collection('employees').where('employeeCode', '==', employeeCode).limit(3).get()
  if (duplicates.docs.some(item => item.id !== existing?.id)) throw new HttpsError('already-exists', 'رقم الموظف مستخدم بالفعل.')

  let accountUid = requestedUid || existing?.data().firebaseUid || ''
  if (accountUid) {
    let authUser
    try { authUser = await getAuth().getUser(accountUid) }
    catch { throw new HttpsError('not-found', 'Firebase UID لا يطابق حساباً موجوداً في Authentication.') }
    if (!authUser.emailVerified || String(authUser.email).toLowerCase() !== email) {
      throw new HttpsError('failed-precondition', 'بريد الحساب في Firebase يجب أن يكون موثقاً ومطابقاً لبريد ملف الموظف.')
    }
    if (email === OWNER_EMAIL) throw new HttpsError('failed-precondition', 'حساب المالك الرئيسي لا يمكن ربطه كحساب موظف.')
  }
  const documentId = accountUid || existing?.id || `unlinked-${employeeCode}`
  const oldUid = String(existing?.data().firebaseUid ?? '')
  const profile = {
    firebaseUid: accountUid,
    employeeCode,
    fullName,
    email,
    department,
    isActive,
    deviceStatus,
    updatedAt: FieldValue.serverTimestamp(),
    updatedByUid: manager.uid,
  }
  const batch = db.batch()
  batch.set(db.collection('employees').doc(documentId), existing ? profile : { ...profile, createdAt: FieldValue.serverTimestamp(), createdByUid: manager.uid }, { merge: true })
  if (existing && existing.id !== documentId) batch.delete(existing.ref)
  if (oldUid && oldUid !== accountUid) batch.set(db.collection('userRoles').doc(oldUid), { role: 'employee', status: 'REVOKED', employeeCode: oldCode, revokedAt: FieldValue.serverTimestamp() }, { merge: true })
  if (accountUid) {
    batch.set(db.collection('userRoles').doc(accountUid), {
      uid: accountUid,
      email,
      role: 'employee',
      status: isActive ? 'ACTIVE' : 'REVOKED',
      employeeCode,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true })
  }
  batch.set(db.collection('adminLogs').doc(), {
    actorUid: manager.uid,
    action: existing ? 'EMPLOYEE_UPDATED' : 'EMPLOYEE_CREATED',
    previousValue: existing ? `${existing.data().fullName} · ${oldCode}` : null,
    newValue: `${fullName} · ${employeeCode}`,
    createdAt: FieldValue.serverTimestamp(),
  })
  await batch.commit()
  return { id: employeeCode, accountUid: accountUid || null, name: fullName, email, department, active: isActive, device: deviceStatus }
})

exports.deleteEmployeeProfile = onCall(async request => {
  const manager = await requireManager(request)
  const employeeCode = String(request.data?.employeeCode ?? '').trim()
  if (!/^\d{5}$/.test(employeeCode)) throw new HttpsError('invalid-argument', 'رقم الموظف غير صالح.')
  const result = await db.collection('employees').where('employeeCode', '==', employeeCode).limit(2).get()
  const target = result.docs[0]
  if (!target) throw new HttpsError('not-found', 'لم يُعثر على ملف الموظف.')
  const employee = target.data()
  const batch = db.batch()
  batch.delete(target.ref)
  if (employee.firebaseUid) batch.set(db.collection('userRoles').doc(employee.firebaseUid), { role: 'employee', status: 'REVOKED', email: employee.email, employeeCode, revokedAt: FieldValue.serverTimestamp() }, { merge: true })
  batch.set(db.collection('adminLogs').doc(), {
    actorUid: manager.uid,
    action: 'EMPLOYEE_PROFILE_DELETED',
    previousValue: `${employee.fullName} · ${employeeCode}`,
    newValue: null,
    createdAt: FieldValue.serverTimestamp(),
  })
  await batch.commit()
  return { deleted: true, employeeCode }
})

exports.setModeratorAccess = onCall(async request => {
  const manager = await requireManager(request)
  if (manager.role !== 'owner') throw new HttpsError('permission-denied', 'منح أو سحب دور المشرف محصور بمالك النظام.')
  const uid = String(request.data?.uid ?? '').trim()
  const email = String(request.data?.email ?? '').trim().toLowerCase()
  const enabled = request.data?.enabled === true
  if (!uid) throw new HttpsError('invalid-argument', 'Firebase UID مطلوب.')
  let user
  try { user = await getAuth().getUser(uid) }
  catch { throw new HttpsError('not-found', 'لم يُعثر على الحساب في Firebase Authentication.') }
  if (!user.emailVerified || String(user.email).toLowerCase() !== email || email === OWNER_EMAIL) {
    throw new HttpsError('failed-precondition', 'يجب أن يطابق UID البريد الموثق للحساب، ولا يمكن تغيير دور المالك.')
  }
  await db.collection('userRoles').doc(uid).set({
    uid,
    email,
    role: enabled ? 'moderator' : 'revoked',
    accessLevel: 'moderator',
    status: enabled ? 'ACTIVE' : 'REVOKED',
    updatedAt: FieldValue.serverTimestamp(),
    ...(enabled ? { grantedAt: FieldValue.serverTimestamp(), grantedByUid: manager.uid } : { revokedAt: FieldValue.serverTimestamp(), revokedByUid: manager.uid }),
  }, { merge: true })
  await db.collection('adminLogs').add({
    actorUid: manager.uid,
    action: enabled ? 'MODERATOR_GRANTED' : 'MODERATOR_REVOKED',
    previousValue: null,
    newValue: email,
    createdAt: FieldValue.serverTimestamp(),
  })
  return { uid, email, status: enabled ? 'ACTIVE' : 'REVOKED' }
})

exports.registerAttendance = onCall(async request => {
  const role = await requireEmployee(request)
  const action = request.data?.action
  const latitude = Number(request.data?.latitude)
  const longitude = Number(request.data?.longitude)
  if (!['check-in', 'check-out'].includes(action)) throw new HttpsError('invalid-argument', 'نوع عملية الحضور غير صالح.')
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    throw new HttpsError('invalid-argument', 'إحداثيات الموقع غير صالحة.')
  }

  const employeeRef = db.collection('employees').doc(request.auth.uid)
  const locationRef = db.collection('workLocations').doc('primary')
  const [employeeSnapshot, locationSnapshot] = await Promise.all([employeeRef.get(), locationRef.get()])
  if (!employeeSnapshot.exists || !employeeSnapshot.data().isActive) throw new HttpsError('permission-denied', 'ملف الموظف غير موجود أو غير نشط.')
  const employee = employeeSnapshot.data()
  if (String(employee.employeeCode) !== String(role.employeeCode)) throw new HttpsError('permission-denied', 'رمز الموظف لا يطابق ملف الحساب.')
  if (!locationSnapshot.exists || !locationSnapshot.data().isActive) throw new HttpsError('failed-precondition', 'لم يحدد المدير موقع العمل بعد.')
  const location = locationSnapshot.data()
  if (location.radiusMeters !== GEOFENCE_RADIUS_METERS) throw new HttpsError('failed-precondition', 'نصف قطر الموقع يجب أن يساوي 600 متر.')
  const distance = distanceMeters({ latitude, longitude }, { latitude: location.latitude, longitude: location.longitude })
  if (distance > GEOFENCE_RADIUS_METERS) return { geofenceStatus: 'outside', attendance: null }

  const date = cairoDate()
  const attendanceRef = db.collection('attendances').doc(`${request.auth.uid}_${date}`)
  await db.runTransaction(async transaction => {
    const current = await transaction.get(attendanceRef)
    const record = current.data()
    if (action === 'check-in') {
      if (record?.checkInAt) throw new HttpsError('already-exists', 'تم تسجيل الحضور لهذا اليوم بالفعل.')
      transaction.set(attendanceRef, {
        employeeFirebaseUid: request.auth.uid,
        employeeCode: employee.employeeCode,
        employeeName: employee.fullName,
        employee: { employeeCode: employee.employeeCode, fullName: employee.fullName },
        workDate: date,
        checkInAt: FieldValue.serverTimestamp(),
        checkOutAt: null,
        checkInLatitude: latitude,
        checkInLongitude: longitude,
        status: 'PRESENT',
        locationCheckStatus: 'INSIDE',
      })
      return
    }
    if (!record?.checkInAt) throw new HttpsError('failed-precondition', 'يجب تسجيل الحضور أولاً.')
    if (record.checkOutAt) throw new HttpsError('already-exists', 'تم تسجيل الانصراف لهذا اليوم بالفعل.')
    transaction.update(attendanceRef, {
      checkOutAt: FieldValue.serverTimestamp(),
      checkOutLatitude: latitude,
      checkOutLongitude: longitude,
      locationCheckStatus: 'INSIDE',
    })
  })

  const saved = (await attendanceRef.get()).data()
  const timeText = value => value?.toDate ? cairoTime(value.toDate()) : undefined
  return {
    geofenceStatus: 'inside',
    attendance: {
      id: `${request.auth.uid}:${date}`,
      employeeId: employee.employeeCode,
      employeeName: employee.fullName,
      date,
      checkIn: timeText(saved.checkInAt),
      checkOut: timeText(saved.checkOutAt),
      status: 'present',
      gpsVerified: true,
    },
  }
})

function csvCell(value) {
  const text = String(value ?? '')
  return `"${text.replaceAll('"', '""')}"`
}

exports.generateMonthlyAttendanceReport = onSchedule(
  { schedule: '0 6 1 * *', timeZone: 'Africa/Cairo' },
  async () => {
    const today = new Date()
    const cairoParts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit' }).formatToParts(today)
    const parts = Object.fromEntries(cairoParts.map(part => [part.type, part.value]))
    let year = Number(parts.year)
    let month = Number(parts.month) - 1
    if (month === 0) { month = 12; year -= 1 }
    const monthText = String(month).padStart(2, '0')
    const fromDate = `${year}-${monthText}-01`
    const toDate = `${year}-${monthText}-${String(new Date(Date.UTC(year, month, 0)).getUTCDate()).padStart(2, '0')}`
    const records = await db.collection('attendances')
      .where('workDate', '>=', fromDate)
      .where('workDate', '<=', toDate)
      .orderBy('workDate', 'asc')
      .get()
    const header = ['تاريخ العمل', 'رقم الموظف', 'اسم الموظف', 'الحضور', 'الانصراف', 'الحالة', 'حالة الموقع']
    const rows = records.docs.map(snapshot => {
      const item = snapshot.data()
      return [item.workDate, item.employeeCode, item.employeeName, item.checkInAt?.toDate ? cairoTime(item.checkInAt.toDate()) : '', item.checkOutAt?.toDate ? cairoTime(item.checkOutAt.toDate()) : '', item.status, item.locationCheckStatus]
    })
    const csv = `\uFEFF${[header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n')}`
    const storagePath = `monthly-reports/${year}-${monthText}.csv`
    await getStorage().bucket().file(storagePath).save(csv, {
      resumable: false,
      contentType: 'text/csv; charset=utf-8',
      metadata: { cacheControl: 'private, no-store' },
    })
    await db.collection('monthlyReports').doc(`${year}-${monthText}`).set({
      reportYear: year,
      reportMonth: month,
      storagePath,
      generatedAt: Timestamp.now(),
      generationStatus: 'COMPLETED',
      recordCount: rows.length,
    })
  },
)
