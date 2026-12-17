import { useEffect, useMemo, useState } from 'react'
import { Check, Clock3, Fingerprint, LogOut, MapPin, ShieldCheck, Smartphone } from 'lucide-react'
import type { Attendance, Employee } from '../types'
import { EmptyState, PageHeading, StatusBadge } from '../components/UI'
import { attendanceService, deviceService, employeeService, locationService } from '../services/api'

const cairoToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
export default function EmployeeAttendancePage() {
  const [employee, setEmployee] = useState<Employee | null>(null)
  const [attendance, setAttendance] = useState<Attendance | null>(null)
  const [locationCount, setLocationCount] = useState(0)
  const [deviceText, setDeviceText] = useState('جارٍ ربط هذا الجهاز…')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const today = useMemo(cairoToday, [])
  useEffect(() => {
    let active = true
    Promise.all([employeeService.getCurrentEmployee(), attendanceService.getAttendance({ from: today, to: today }), locationService.getWorkLocations(), deviceService.registerCurrentDevice()])
      .then(([employeeResult, attendanceResult, locations, device]) => {
        if (!active) return
        if (employeeResult.error) setNotice(employeeResult.error.message)
        setEmployee(employeeResult.data ?? null)
        setAttendance(attendanceResult.data?.find(row => row.date === today) ?? null)
        setLocationCount(locations.data?.length ?? 0)
        setDeviceText(device.error ? device.error.message : `تم ربط ${device.data?.label ?? 'الجهاز الحالي'}`)
        const error = attendanceResult.error ?? locations.error
        if (error) setNotice(error.message)
      }).catch(() => { if (active) setNotice('تعذر تحميل سجل الحضور الحالي.') })
    return () => { active = false }
  }, [today])
  const record = async (kind: 'in' | 'out') => {
    if (!navigator.geolocation) { setNotice('خدمة تحديد الموقع غير متاحة في هذا الجهاز أو المتصفح.'); return }
    setBusy(true); setNotice('جارٍ التحقق من الموقع…')
    navigator.geolocation.getCurrentPosition(async position => {
      if (position.coords.accuracy > 100) { setBusy(false); setNotice('دقة الموقع ضعيفة. انتقل إلى مكان مفتوح وحاول مجدداً.'); return }
      const result = kind === 'in'
        ? await attendanceService.registerCheckIn({ latitude: position.coords.latitude, longitude: position.coords.longitude })
        : await attendanceService.registerCheckOut({ latitude: position.coords.latitude, longitude: position.coords.longitude })
      setBusy(false)
      if (result.error) { setNotice(result.error.message); return }
      setAttendance(result.data?.attendance ?? null)
      setNotice(kind === 'in' ? 'تم تسجيل الحضور.' : 'تم تسجيل الانصراف.')
    }, error => {
      setBusy(false)
      setNotice(error.code === error.PERMISSION_DENIED ? 'لم يتم السماح بالوصول إلى الموقع. فعّل إذن الموقع للمتصفح.' : 'تعذر قراءة الموقع الحالي. تحقق من GPS وحاول مجدداً.')
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 })
  }
  const hasIn = Boolean(attendance?.checkIn)
  const hasOut = Boolean(attendance?.checkOut)
  return <>
    <PageHeading eyebrow="حسابك الوظيفي" title="تسجيل الحضور والانصراف" description="تسجل هذه الصفحة حضور وانصراف المدير أو المشرف المرتبط بملف موظف." />
    {notice && <div className="inline-notice" role="status">{notice}</div>}
    {!employee ? <section className="panel empty-panel"><EmptyState title="لا يوجد ملف موظف مرتبط بالحساب" description="يحتاج المالك أو المدير إلى إنشاء ملفك في قسمك، ثم سجّل الدخول باستخدام بريدك ورقم الموظف المكوّن من خمسة أرقام." icon="records" /></section> : <>
      <section className="panel self-attendance-header"><div><span className="eyebrow">{today}</span><h2>{employee.name}</h2><p>الرقم الوظيفي {employee.id} · {employee.department || 'دون قسم'}</p></div><StatusBadge status={hasOut ? 'approved' : hasIn ? 'pending' : 'rejected'}>{hasOut ? 'اكتمل اليوم' : hasIn ? 'تم الحضور' : 'لم يسجل حضور'}</StatusBadge></section>
      <div className="self-attendance-grid"><button className={`self-punch-card ${hasIn ? 'completed' : ''}`} disabled={busy || hasIn || locationCount === 0} onClick={() => void record('in')}><span className="icon-tile"><Fingerprint size={24} /></span><strong>{busy ? 'جارٍ التحقق…' : hasIn ? 'تم تسجيل الحضور' : 'تسجيل الحضور'}</strong><span>{attendance?.checkIn ?? 'بداية يوم العمل'}</span>{hasIn && <Check size={20} />}</button><button className={`self-punch-card ${hasOut ? 'completed' : ''}`} disabled={busy || !hasIn || !attendance?.locationId || hasOut || locationCount === 0} onClick={() => void record('out')}><span className="icon-tile"><LogOut size={24} /></span><strong>{hasOut ? 'تم تسجيل الانصراف' : 'تسجيل الانصراف'}</strong><span>{attendance?.checkOut ?? (hasIn ? 'سجّل عند مغادرة الموقع نفسه' : 'يتاح بعد تسجيل الحضور')}</span>{hasOut && <Check size={20} />}</button></div>
      <div className="self-attendance-facts"><section className="panel"><Clock3 size={18} /><div><small>وقت الحضور</small><strong>{attendance?.checkIn ?? '—'}</strong></div></section><section className="panel"><LogOut size={18} /><div><small>وقت الانصراف</small><strong>{attendance?.checkOut ?? '—'}</strong></div></section><section className="panel"><MapPin size={18} /><div><small>مواقع متاحة</small><strong>{locationCount}</strong></div></section><section className="panel"><Smartphone size={18} /><div><small>حالة الجهاز</small><strong>{deviceText}</strong></div></section></div>
      <div className="form-callout"><ShieldCheck size={16} />يتطلب إكمال اليوم تسجيل الحضور والانصراف. يجب إجراء الانصراف من نطاق الموقع نفسه. تحقق الموقع من المتصفح لا يمنع وحده GPS المزيّف أو VPN؛ الفحص النهائي يحتاج جهة خلفية موثوقة.</div>
    </>}
  </>
}
