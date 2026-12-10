const { initializeApp } = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')
const { getDataConnect } = require('firebase-admin/data-connect')
const { getStorage } = require('firebase-admin/storage')
const { setGlobalOptions } = require('firebase-functions/v2')
const { HttpsError, onCall } = require('firebase-functions/v2/https')
const { onSchedule } = require('firebase-functions/v2/scheduler')

const adminApp = initializeApp()
setGlobalOptions({ region: 'us-central1', maxInstances: 5 })

const OWNER_EMAIL = 'yusufgibrel3@gmail.com'
const { connectorConfig, getMonthlyReportRows, saveMonthlyReportArchive } = require('@ru-here/dataconnect-admin')
const dataConnect = getDataConnect(connectorConfig)

function verifiedUser(request) {
  if (!request.auth || !request.auth.token.email) throw new HttpsError('unauthenticated', 'سجّل الدخول أولاً.')
  const email = String(request.auth.token.email).trim().toLowerCase()
  if (email !== OWNER_EMAIL && request.auth.token.email_verified !== true) throw new HttpsError('unauthenticated', 'تحقق من بريد الحساب أولاً.')
  return {
    uid: request.auth.uid,
    email,
    claims: request.auth.token,
  }
}

function requireOwner(request) {
  const caller = verifiedUser(request)
  if (caller.email !== OWNER_EMAIL) throw new HttpsError('permission-denied', 'هذا الإجراء محصور بمالك النظام.')
  return caller
}

function requireManager(request) {
  const caller = verifiedUser(request)
  if (caller.email !== OWNER_EMAIL && caller.claims.role !== 'moderator') {
    throw new HttpsError('permission-denied', 'هذه العملية متاحة للمالك أو للمشرفين النشطين فقط.')
  }
  return caller
}

async function getVerifiedTarget(uid, email) {
  if (!uid || !email) throw new HttpsError('invalid-argument', 'البريد الإلكتروني وFirebase UID مطلوبان.')
  let target
  try { target = await getAuth().getUser(uid) }
  catch { throw new HttpsError('not-found', 'لم يُعثر على الحساب في Firebase Authentication.') }
  if (!target.emailVerified || String(target.email || '').trim().toLowerCase() !== email) {
    throw new HttpsError('failed-precondition', 'يجب أن يطابق UID البريد الموثق للحساب.')
  }
  if (email === OWNER_EMAIL) throw new HttpsError('failed-precondition', 'لا يمكن تغيير دور المالك الرئيسي.')
  return target
}

async function updateClaims(target, patch, remove = []) {
  const claims = { ...(target.customClaims || {}), ...patch }
  for (const key of remove) delete claims[key]
  await getAuth().setCustomUserClaims(target.uid, claims)
}

exports.setModeratorAccess = onCall(async request => {
  requireOwner(request)
  const uid = String(request.data?.uid || '').trim()
  const email = String(request.data?.email || '').trim().toLowerCase()
  const enabled = request.data?.enabled === true
  const target = await getVerifiedTarget(uid, email)

  if (enabled) {
    if (target.customClaims?.role === 'employee') throw new HttpsError('failed-precondition', 'أزل ربط الحساب كموظف قبل منحه دور المشرف.')
    await updateClaims(target, { role: 'moderator' }, ['employeeCode'])
  } else {
    if (target.customClaims?.role !== 'moderator') throw new HttpsError('failed-precondition', 'الحساب لا يحمل دور مشرف نشطاً.')
    await updateClaims(target, {}, ['role', 'employeeCode'])
  }
  return { uid, email, status: enabled ? 'ACTIVE' : 'REVOKED' }
})

exports.setEmployeeAccess = onCall(async request => {
  requireManager(request)
  const uid = String(request.data?.uid || '').trim()
  const email = String(request.data?.email || '').trim().toLowerCase()
  const employeeCode = String(request.data?.employeeCode || '').trim()
  const enabled = request.data?.enabled === true
  const target = await getVerifiedTarget(uid, email)

  if (enabled) {
    if (!/^\d{5}$/.test(employeeCode)) throw new HttpsError('invalid-argument', 'رقم الموظف يجب أن يتكون من خمسة أرقام.')
    if (target.customClaims?.role === 'moderator') throw new HttpsError('failed-precondition', 'لا يمكن ربط حساب مشرف كموظف.')
    await updateClaims(target, { role: 'employee', employeeCode })
  } else {
    if (target.customClaims?.role !== 'employee') return { uid, email, status: 'REVOKED' }
    await updateClaims(target, {}, ['role', 'employeeCode'])
  }
  return { uid, email, status: enabled ? 'ACTIVE' : 'REVOKED' }
})

function csvCell(value) {
  const text = String(value ?? '')
  return `"${text.replaceAll('"', '""')}"`
}

function cairoTime(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(value))
}

function previousCairoMonth(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit',
  }).formatToParts(now).map(part => [part.type, part.value]))
  let year = Number(parts.year)
  let month = Number(parts.month) - 1
  if (month === 0) { month = 12; year -= 1 }
  const monthText = String(month).padStart(2, '0')
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return { year, month, monthText, fromDate: `${year}-${monthText}-01`, toDate: `${year}-${monthText}-${String(lastDay).padStart(2, '0')}` }
}

exports.generateMonthlyAttendanceReport = onSchedule(
  { schedule: '0 6 1 * *', timeZone: 'Africa/Cairo' },
  async () => {
    const period = previousCairoMonth()
    const response = await getMonthlyReportRows(
      dataConnect,
      { fromDate: period.fromDate, toDate: period.toDate },
      { impersonate: { unauthenticated: true } },
    )
    const records = response.data?.rows || []
    const header = ['تاريخ العمل', 'رقم الموظف', 'اسم الموظف', 'الحضور', 'الانصراف', 'الحالة', 'حالة الموقع']
    const rows = records.map(item => [
      item.workDate, item.employeeCode, item.employeeName, cairoTime(item.checkInAt), cairoTime(item.checkOutAt),
      item.status, item.locationCheckStatus,
    ])
    const csv = `\uFEFF${[header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n')}`
    const storagePath = `monthly-reports/${period.year}-${period.monthText}.csv`
    await getStorage(adminApp).bucket().file(storagePath).save(csv, {
      resumable: false,
      contentType: 'text/csv; charset=utf-8',
      metadata: { cacheControl: 'private, no-store' },
    })
    await saveMonthlyReportArchive(
      dataConnect,
      { reportYear: period.year, reportMonth: period.month, storagePath, recordCount: rows.length },
      { impersonate: { unauthenticated: true } },
    )
  },
)
