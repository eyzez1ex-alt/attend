import { useEffect, useState } from 'react'
import { Activity, ArrowDownToLine, ArrowUpRight, CalendarDays, CalendarRange, Check, CircleAlert, Clock3, Download, FileSpreadsheet, FileText, Filter, MapPin, Pencil, Plus, RotateCcw, Search, ShieldCheck, Smartphone, Trash2, UserMinus, UserPlus, Users, X } from 'lucide-react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import type { Attendance, AttendanceStatus, AuditEntry, Employee, ModeratorAccess, MonthlyReportArchiveItem, OfficialHoliday, Vacation, WorkShift } from '../types'
import { Button, EmptyState, FormField, MetricCard, Modal, MonthCalendar, PageHeading, StatusBadge, type CalendarMark } from '../components/UI'
import { MODERATOR_OWNER_EMAIL, canDownloadModeratorReports, canGrantModeratorAccess } from '../constants/access'
import { useAuthSession } from '../hooks/useAuthSession'
import { accessService, attendanceService, auditService, departmentService, employeeRequestService, employeeService, holidayService, managerService, monthlyReportService, shiftService, vacationService, weeklyHolidayService } from '../services/api'
import { countCompletedAttendanceDays } from '../utils/attendance'

const holidayLabels: Record<OfficialHoliday['category'], string> = { national: 'وطنية', religious: 'دينية', government: 'بقرار حكومي', postponed: 'مؤجلة رسمياً', special: 'مناسبة خاصة', weekly: 'أسبوعية' }
const statusChoices: { id: AttendanceStatus; label: string }[] = [
  { id: 'present', label: 'حاضر' }, { id: 'absent', label: 'غائب' }, { id: 'late', label: 'متأخر' },
  { id: 'leave', label: 'في إجازة' }, { id: 'official-holiday', label: 'عطلة رسمية' }, { id: 'weekly-holiday', label: 'عطلة أسبوعية' },
]
const shiftLabels: Record<WorkShift['name'], string> = { morning: 'صباحية', evening: 'مسائية', night: 'ليلية' }
const cairoToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())

function InlineNotice({ children, onClose }: { children: React.ReactNode; onClose?: () => void }) {
  return <div className="inline-notice"><CircleAlert size={17} /><span>{children}</span>{onClose && <button className="icon-button" aria-label="إخفاء" onClick={onClose}><X size={15} /></button>}</div>
}

export function AdminOverview() {
  const { session } = useAuthSession()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [todayRows, setTodayRows] = useState<Attendance[]>([])
  const [weekRows, setWeekRows] = useState<Attendance[]>([])
  const [monthRows, setMonthRows] = useState<Attendance[]>([])
  const [vacations, setVacations] = useState<Vacation[]>([])
  const [activity, setActivity] = useState<AuditEntry[]>([])
  const [attendanceRate, setAttendanceRate] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  const monthStart = `${today.slice(0, 7)}-01`
  const weekStartDate = new Date(`${today}T00:00:00Z`)
  weekStartDate.setUTCDate(weekStartDate.getUTCDate() - 6)
  const weekStart = weekStartDate.toISOString().slice(0, 10)
  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([
      employeeService.getEmployees(),
      attendanceService.getAttendance({ from: monthStart, to: today }),
      attendanceService.getAttendance({ from: weekStart, to: today }),
      attendanceService.getAbsenceReport({ from: monthStart, to: today }),
      vacationService.getVacations(),
      auditService.getHistory(),
      attendanceService.getAttendanceStatistics({ from: monthStart, to: today }),
    ]).then(([employeeResult, attendanceResult, weekResult, absenceResult, vacationResult, auditResult, statsResult]) => {
      if (!active) return
      const errors = [employeeResult.error, attendanceResult.error, weekResult.error, absenceResult.error, vacationResult.error, auditResult.error]
        .filter((error): error is NonNullable<typeof error> => Boolean(error))
      if (errors.length) setNotice(errors[0].message)
      setEmployees(employeeResult.data ?? [])
      setTodayRows(attendanceResult.data?.filter(row => row.date === today) ?? [])
      setWeekRows(weekResult.data ?? [])
      setMonthRows(attendanceResult.data ?? [])
      setVacations(vacationResult.data ?? [])
      setActivity(auditResult.data ?? [])
      setAttendanceRate(statsResult.data?.attendancePercentage ?? null)
      if (statsResult.error && statsResult.error.code !== 'WEEKLY_RULES_NOT_CONFIGURED' && !errors.length) setNotice(statsResult.error.message)
      else if (statsResult.error?.code === 'WEEKLY_RULES_NOT_CONFIGURED' && !errors.length) setNotice(statsResult.error.message)
      setLoading(false)
    }).catch(() => {
      if (!active) return
      setNotice('تعذر تحميل لوحة المتابعة. تحقق من اتصال الإنترنت وإعداد الخدمة.')
      setLoading(false)
    })
    return () => { active = false }
  }, [monthStart, today, weekStart])
  const completedRows = (rows: Attendance[]) => rows.filter(row => (row.status === 'present' || row.status === 'late') && row.checkIn && row.checkOut)
  const presentToday = countCompletedAttendanceDays(todayRows)
  const absentToday = todayRows.filter(row => row.status === 'absent').length
  const lateToday = completedRows(todayRows).filter(row => row.status === 'late').length
  const onLeaveToday = vacations.filter(vacation => vacation.status === 'approved' && vacation.startDate <= today && vacation.endDate >= today).length
  const makeBars = (rows: Attendance[], dates: string[]) => {
    const completed = completedRows(rows)
    const values = dates.map(date => ({
      date,
      value: new Set(completed.filter(row => row.date === date).map(row => row.employeeId)).size,
      label: new Intl.DateTimeFormat('ar-EG', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`)),
    }))
    const maximum = Math.max(1, ...values.map(item => item.value))
    return values.map(item => ({ ...item, height: Math.max(item.value ? 8 : 0, Math.round(item.value / maximum * 100)) }))
  }
  const weekDates = Array.from({ length: 7 }, (_, index) => {
    const value = new Date(`${weekStart}T00:00:00Z`)
    value.setUTCDate(value.getUTCDate() + index)
    return value.toISOString().slice(0, 10)
  }).filter(date => date <= today)
  const weeklyBars = makeBars(weekRows, weekDates)
  const monthWeeks = Array.from({ length: Math.ceil(Number(today.slice(8, 10)) / 7) }, (_, index) => {
    const startDay = index * 7 + 1
    const endDay = Math.min(startDay + 6, Number(today.slice(8, 10)))
    const start = `${today.slice(0, 7)}-${String(startDay).padStart(2, '0')}`
    const end = `${today.slice(0, 7)}-${String(endDay).padStart(2, '0')}`
    return { date: start, value: new Set(completedRows(monthRows).filter(row => row.date >= start && row.date <= end).map(row => `${row.employeeId}:${row.date}`)).size, label: `الأسبوع ${index + 1}` }
  })
  const maxMonth = Math.max(1, ...monthWeeks.map(item => item.value))
  return <>
    <PageHeading eyebrow="مساحة المشرف" title="نظرة عامة" description="تابع حالة الحضور والموظفين من مكان واحد." actions={<Button variant="secondary" onClick={() => window.location.assign('/admin/reports')}><ArrowUpRight size={16} />عرض التقارير</Button>} />
    {notice && <InlineNotice onClose={() => setNotice('')}>{notice}</InlineNotice>}
    <div className="metric-grid six-metrics">
      <MetricCard label="إجمالي الموظفين" value={loading ? '—' : String(employees.length)} detail={loading ? 'جارٍ التحميل' : 'من ملفات الموظفين المسجلة'} icon={Users} empty={loading} /><MetricCard label="حاضرون اليوم" value={loading ? '—' : String(presentToday)} detail="يتطلب الحضور والانصراف" icon={Check} empty={loading} /><MetricCard label="غياب مسجل اليوم" value={loading ? '—' : String(absentToday)} detail="السجلات المسجلة لتاريخ اليوم" icon={Activity} empty={loading} />
      <MetricCard label="في إجازة معتمدة" value={loading ? '—' : String(onLeaveToday)} detail="طلبات معتمدة تشمل اليوم" icon={CalendarDays} empty={loading} /><MetricCard label="نسبة الحضور" value={attendanceRate === null ? '—' : `${attendanceRate}%`} detail={attendanceRate === null ? 'اضبط أيام العطلة الأسبوعية' : 'من أيام العمل المؤهلة هذا الشهر'} icon={ArrowUpRight} empty={loading || attendanceRate === null} /><MetricCard label="تأخر مكتمل اليوم" value={loading ? '—' : String(lateToday)} detail="بعد تسجيل الحضور والانصراف" icon={Clock3} empty={loading} />
    </div>
    <div className="overview-grid">
      <section className="panel chart-panel"><div className="panel-heading"><div><h2>نظرة الحضور</h2><p>أيام حضور مكتملة حسب الأسبوع من بداية الشهر</p></div><span className="select-shell">هذا الشهر <Filter size={14} /></span></div>{monthRows.length ? <div className="overview-bars">{monthWeeks.map(item => <div className="overview-bar-column" key={item.date}><div className="overview-bar-value">{item.value}</div><div className="overview-bar-track"><i style={{ height: `${Math.max(item.value ? 8 : 0, Math.round(item.value / maxMonth * 100))}%` }} /></div><span>{item.label}</span></div>)}</div> : <div className="chart-empty-note overview-chart-empty"><Activity size={18} /><strong>{loading ? 'جارٍ تحميل السجلات' : 'لا توجد بيانات للرسم'}</strong><span>سيظهر المخطط بعد تسجيل حضور فعلي.</span></div>}</section>
      <section className="panel weekly-panel"><div className="panel-heading"><div><h2>ملخص أسبوعي</h2><p>أيام حضور مكتملة خلال آخر سبعة أيام</p></div><Activity size={17} className="muted-icon" /></div><div className="weekly-empty">{weekRows.length ? <div className="overview-bars overview-bars-week">{weeklyBars.map(item => <div className="overview-bar-column" key={item.date}><div className="overview-bar-value">{item.value}</div><div className="overview-bar-track"><i style={{ height: `${item.height}%` }} /></div><span>{item.label}</span></div>)}</div> : <EmptyState title={loading ? 'جارٍ تحميل السجلات' : 'بانتظار أول سجل'} description="تُحمّل المؤشرات من قاعدة البيانات عند توفر سجلات حضور فعلية." />}</div></section>
    </div>
    <section className="panel monthly-panel"><div className="panel-heading"><div><h2>الحضور الشهري</h2><p>أيام حضور مكتملة أسبوعاً بأسبوع</p></div><CalendarDays size={17} className="muted-icon" /></div>{monthRows.length ? <div className="monthly-empty overview-month-bars">{monthWeeks.map(item => <span key={item.date}><strong>{item.value}</strong><i>{item.label}</i></span>)}</div> : <div className="monthly-empty"><Activity size={18} /><strong>{loading ? 'جارٍ تحميل البيانات' : 'لا توجد بيانات شهرية'}</strong><span>ستظهر المقارنة بعد تسجيل حضور فعلي.</span></div>}</section>
    <div className="overview-grid lower-grid">
      <section className="panel"><div className="panel-heading"><div><h2>آخر النشاطات</h2><p>تحديثات الحضور والإدارة</p></div><button className="text-link" onClick={() => window.location.assign('/admin/attendance')}>كل السجلات <ArrowUpRight size={14} /></button></div>{activity.length ? <div className="overview-activity">{activity.slice(0, 5).map(item => <div key={item.id}><span className="overview-activity-dot" /><div><strong>{item.recordLabel}</strong><small>{item.summary}</small></div><time>{item.changedAt}</time></div>)}</div> : <EmptyState title={loading ? 'جارٍ تحميل النشاط' : 'لا توجد نشاطات حديثة'} description="ستظهر تعديلات الإدارة بعد تسجيلها في قاعدة البيانات." icon="records" />}</section>
      <section className="panel quick-panel"><div className="panel-heading"><div><h2>إجراءات سريعة</h2><p>ابدأ من أكثر المهام استخداماً</p></div></div><div className="quick-links">
        {session?.role === 'owner' && <a href="/admin/employees"><span><Users size={18} /></span><div><strong>إضافة موظف</strong><small>إنشاء ملف موظف جديد</small></div><ArrowUpRight size={15} /></a>}
        <a href="/admin/attendance"><span><Clock3 size={18} /></span><div><strong>مراجعة الحضور</strong><small>استعراض أو تعديل السجلات</small></div><ArrowUpRight size={15} /></a>
        <a href="/admin/location"><span><MapPin size={18} /></span><div><strong>إعداد موقع العمل</strong><small>تحديد النطاق الجغرافي</small></div><ArrowUpRight size={15} /></a>
      </div></section>
    </div>
  </>
}

type EmployeeDraft = Omit<Employee, 'id'> & { id: string }
const blankEmployee: EmployeeDraft = { id: '', name: '', email: '', department: '', weeklyOffDays: [], monthlyOffDates: [], shiftId: '', active: true, device: 'unassigned' }
export function EmployeesPage() {
  const navigate = useNavigate()
  const { session } = useAuthSession()
  const isOwner = session?.role === 'owner'
  const canManageTeam = isOwner || session?.role === 'manager'
  const [searchParams, setSearchParams] = useSearchParams()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [query, setQuery] = useState('')
  const [department, setDepartment] = useState('')
  const [status, setStatus] = useState('')
  const [departmentOptions, setDepartmentOptions] = useState<{ id: string; name: string }[]>([])
  const [shiftOptions, setShiftOptions] = useState<WorkShift[]>([])
  const [dialog, setDialog] = useState<'add' | 'edit' | 'details' | null>(null)
  const [draft, setDraft] = useState<EmployeeDraft>(blankEmployee)
  const [notice, setNotice] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null)
  const [resetTarget, setResetTarget] = useState<Employee | null>(null)
  const [removeDepartmentTarget, setRemoveDepartmentTarget] = useState<Employee | null>(null)
  const [departmentBusy, setDepartmentBusy] = useState(false)
  useEffect(() => {
    let active = true
    Promise.all([employeeService.getEmployees(), departmentService.getDepartments(), shiftService.getShifts()]).then(([result, departmentResult, shiftResult]) => {
      if (!active) return
      if (result.error || departmentResult.error || shiftResult.error) setNotice(result.error?.message ?? departmentResult.error?.message ?? shiftResult.error?.message ?? '')
      setEmployees(result.data ?? [])
      setDepartmentOptions((departmentResult.data ?? []).filter(item => item.active).map(({ id, name }) => ({ id, name })))
      setShiftOptions(shiftResult.data ?? [])
    })
    return () => { active = false }
  }, [])
  useEffect(() => {
    const departmentId = searchParams.get('department') ?? ''
    if (departmentId) setDepartment(departmentId)
    if (searchParams.get('new') === '1' && canManageTeam) {
      setDraft({ ...blankEmployee, department: departmentId }); setDialog('add')
      setSearchParams(departmentId ? { department: departmentId } : {}, { replace: true })
    }
  }, [searchParams, canManageTeam, setSearchParams])
  const filtered = employees.filter(e => `${e.name} ${e.id} ${e.email}`.toLowerCase().includes(query.toLowerCase()) && (!department || e.department === department) && (!status || (status === 'active' ? e.active : !e.active)))
  const startAdd = () => { setDraft({ ...blankEmployee, department }); setDialog('add') }
  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!draft.name.trim() || (dialog === 'edit' && !draft.id.trim())) return
    if (dialog === 'add' && !draft.accountUid?.trim()) { setNotice('أدخل UID لحساب Firebase Authentication الموجود مسبقاً.'); return }
    if (!draft.department.trim()) { setNotice('اختر قسماً قبل إضافة الموظف.'); return }
    const result = dialog === 'edit' ? await employeeService.updateEmployee(draft.id, draft) : await employeeService.createEmployee(draft)
    if (result.error) { setNotice(result.error.message); return }
    if (result.data) setEmployees(list => dialog === 'edit' ? list.map(e => e.id === result.data!.id ? result.data! : e) : [...list, result.data!])
    setDialog(null); setNotice(dialog === 'add' && result.data ? `تمت إضافة الموظف. رقمه الوظيفي الفريد: ${result.data.id}.` : 'تم حفظ بيانات الموظف.')
  }
  const deleteEmployee = async () => {
    if (!deleteTarget) return
    const result = await employeeService.deleteEmployee(deleteTarget.id)
    if (result.error) { setNotice(result.error.message); setDeleteTarget(null); return }
    setEmployees(list => list.filter(employee => employee.id !== deleteTarget.id))
    setNotice('حُذف ملف الموظف، وأُلغيت صلاحيته مع الاحتفاظ بسجلات الحضور والإجازات السابقة.')
    setDeleteTarget(null)
  }
  const resetDevice = async () => {
    if (!resetTarget) return
    const result = await employeeService.resetDevice(resetTarget.id)
    if (result.error) setNotice(result.error.message)
    else if (result.data) {
      setEmployees(list => list.map(employee => employee.id === result.data!.id ? result.data! : employee))
      setNotice('أُعيد تعيين الجهاز. سيُسجّل جهاز جديد عند تسجيل دخول الموظف التالي.')
    }
    setResetTarget(null)
  }
  const removeFromDepartment = async () => {
    if (!removeDepartmentTarget) return
    setDepartmentBusy(true)
    const result = await employeeService.updateEmployee(removeDepartmentTarget.id, { department: '' })
    setDepartmentBusy(false)
    if (result.error) { setNotice(result.error.message); setRemoveDepartmentTarget(null); return }
    if (result.data) setEmployees(list => list.map(employee => employee.id === result.data!.id ? result.data! : employee))
    setNotice(`تم إخراج ${removeDepartmentTarget.name} من القسم مع الاحتفاظ بملفه وسجلاته.`)
    setRemoveDepartmentTarget(null)
  }
  const editEmployee = (employee: Employee) => { setDraft({ ...employee }); setDialog('edit') }
  return <>
    <PageHeading eyebrow="دليل الفريق" title="إدارة الموظفين" description="اعرض موظفي الأقسام وأدر حساباتهم وأجهزتهم وجداول دوامهم." actions={canManageTeam && <Button onClick={startAdd}><Plus size={17} />إضافة موظف</Button>} />
    <div className="toolbar panel"><div className="search-box"><Search size={17} /><input aria-label="بحث الموظفين" placeholder="ابحث بالاسم أو الرقم أو البريد" value={query} onChange={e => setQuery(e.target.value)} /></div><div className="toolbar-filters"><select aria-label="تصفية حسب القسم" value={department} onChange={e => setDepartment(e.target.value)}><option value="">كل الأقسام</option>{departmentOptions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select><select aria-label="تصفية حسب الحالة" value={status} onChange={e => setStatus(e.target.value)}><option value="">كل الحالات</option><option value="active">نشط</option><option value="inactive">غير نشط</option></select></div><span className="result-count">{employees.length ? `${filtered.length} نتيجة` : 'لا توجد سجلات'}</span></div>
    {notice && <InlineNotice onClose={() => setNotice('')}>{notice}</InlineNotice>}
    {filtered.length === 0 ? <div className="panel empty-panel"><EmptyState title={employees.length ? 'لا توجد نتائج مطابقة' : 'لا يوجد موظفون مسجلون بعد'} description={employees.length ? 'جرّب تعديل كلمات البحث أو عوامل التصفية.' : canManageTeam ? 'أضف الموظف من داخل قسم نشط.' : 'سيظهر الموظفون هنا بعد إضافتهم إلى الأقسام.'} icon="records" action={!employees.length && canManageTeam && department && <Button variant="secondary" onClick={startAdd}><Plus size={16} />إضافة موظف لهذا القسم</Button>} /></div> : <div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>الموظف</th><th>الرقم الوظيفي</th><th>القسم</th><th>حالة الجهاز</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>{filtered.map(employee => <tr key={employee.id}><td><button className="employee-cell" onClick={() => navigate(`/admin/employees/${encodeURIComponent(employee.id)}`, { state: { employee } })}><span className="table-avatar">{employee.name.slice(0, 1)}</span><span><strong>{employee.name}</strong><small>{employee.email || '—'}</small></span></button></td><td>{employee.id}</td><td>{departmentOptions.find(item => item.id === employee.department)?.name ?? employee.department ?? '—'}</td><td><StatusBadge status={employee.device === 'assigned' ? 'approved' : 'pending'}>{employee.device === 'assigned' ? 'مُعيّن' : employee.device === 'unassigned' ? 'غير مُعيّن' : 'غير متاح'}</StatusBadge></td><td><StatusBadge status={employee.active ? 'approved' : 'rejected'}>{employee.active ? 'نشط' : 'غير نشط'}</StatusBadge></td><td><div className="row-actions"><button className="icon-button" title="عرض التفاصيل" onClick={() => navigate(`/admin/employees/${encodeURIComponent(employee.id)}`, { state: { employee } })}><ArrowUpRight size={16} /></button>{canManageTeam && <button className="icon-button" title="تعديل بيانات الموظف أو نقله لقسم آخر" aria-label={`تعديل بيانات أو نقل ${employee.name}`} onClick={() => editEmployee(employee)}><Pencil size={15} /></button>}{canManageTeam && employee.department && <button className="icon-button" title="إزالة الموظف من القسم" aria-label={`إزالة ${employee.name} من القسم`} onClick={() => setRemoveDepartmentTarget(employee)}><UserMinus size={15} /></button>}{canManageTeam && employee.device === 'assigned' && <button className="icon-button" title="إعادة تعيين الجهاز" aria-label={`إعادة تعيين جهاز ${employee.name}`} onClick={() => setResetTarget(employee)}><RotateCcw size={15} /></button>}{canManageTeam && <button className="text-action" onClick={async () => { const result = await employeeService.updateEmployee(employee.id, { active: !employee.active }); if (result.error) setNotice(result.error.message); else if (result.data) setEmployees(list => list.map(e => e.id === result.data!.id ? result.data! : e)) }}>{employee.active ? 'تعطيل' : 'تفعيل'}</button>}{canManageTeam && <button className="icon-button" title="حذف ملف الموظف" aria-label={`حذف ملف ${employee.name}`} onClick={() => setDeleteTarget(employee)}><Trash2 size={15} /></button>}</div></td></tr>)}</tbody></table></div><div className="table-foot">عرض {filtered.length} من {employees.length} موظف</div></div>}
    {dialog && <Modal title={dialog === 'add' ? 'إضافة موظف' : dialog === 'edit' ? 'تعديل بيانات الموظف' : 'تفاصيل الموظف'} description={dialog === 'add' ? 'أدخل UID حساب Firebase Authentication، وسيُنشأ الرقم الوظيفي تلقائياً.' : 'عدّل بيانات الملف الوظيفي.'} onClose={() => setDialog(null)}>
      {dialog === 'details' ? <div className="detail-list"><div><span>الاسم</span><strong>{draft.name}</strong></div><div><span>الرقم الوظيفي</span><strong>{draft.id}</strong></div><div><span>البريد الإلكتروني</span><strong>{draft.email || '—'}</strong></div><div><span>القسم</span><strong>{draft.department || '—'}</strong></div><div><span>الجهاز</span><strong>{draft.device === 'assigned' ? 'مُعيّن' : draft.device === 'unassigned' ? 'غير مُعيّن' : 'غير متاح'}</strong></div><div><span>حالة الحساب</span><strong>{draft.active ? 'نشط' : 'غير نشط'}</strong></div><Button variant="secondary" onClick={() => setDialog(null)}>إغلاق</Button></div> : <form className="modal-form" onSubmit={save}>
        <FormField label="الاسم الكامل"><input required value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} placeholder="اسم الموظف" /></FormField>
        <FormField label={dialog === 'add' ? 'الرقم الوظيفي (تلقائي)' : 'الرقم الوظيفي'}><input value={dialog === 'add' ? '' : draft.id} readOnly placeholder={dialog === 'add' ? 'يُخصّص رقم فريد بعد الحفظ' : undefined} /></FormField>
        <FormField label="البريد الإلكتروني"><input type="email" required value={draft.email} readOnly={dialog === 'edit' && !isOwner} onChange={e => setDraft({ ...draft, email: e.target.value })} placeholder="name@company.com" /></FormField>
        <FormField label="Firebase Authentication UID"><input required={dialog === 'add' || (dialog === 'edit' && isOwner)} value={draft.accountUid ?? ''} readOnly={dialog === 'edit' && !isOwner} onChange={e => setDraft({ ...draft, accountUid: e.target.value.trim() })} placeholder="انسخ UID من Firebase Authentication" autoComplete="off" /></FormField>
        <div className="form-callout"><ShieldCheck size={15} />أنشئ حساب الموظف في Firebase Authentication أولاً، ثم انسخ UID واستخدم البريد نفسه هنا. لا يمكن التحقق من وجود UID من واجهة المتصفح.</div>
        <FormField label="القسم"><select required value={draft.department} onChange={e => setDraft({ ...draft, department: e.target.value })}><option value="">اختر القسم</option>{departmentOptions.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></FormField>
        <FormField label="الشيفت"><select value={draft.shiftId ?? ''} onChange={e => setDraft({ ...draft, shiftId: e.target.value })}><option value="">بدون شيفت محدد</option>{shiftOptions.filter(item => item.active || item.id === draft.shiftId).map(item => <option key={item.id} value={item.id}>{shiftLabels[item.name]} · {item.startTime}{item.active ? '' : ' (غير مفعّل)'}</option>)}</select></FormField>
        <div className="form-callout"><Smartphone size={15} />يتعرف النظام على الجهاز تلقائياً عند أول تسجيل دخول، ويظل تغيير الجهاز من صلاحيات المدير.</div>
        <FormField label="حالة الحساب"><select value={draft.active ? 'active' : 'inactive'} onChange={e => setDraft({ ...draft, active: e.target.value === 'active' })}><option value="active">نشط</option><option value="inactive">غير نشط</option></select></FormField>
        <div className="modal-actions"><Button type="button" variant="secondary" onClick={() => setDialog(null)}>إلغاء</Button><Button type="submit">{dialog === 'add' ? 'إضافة الموظف' : 'حفظ التعديلات'}</Button></div>
      </form>}
    </Modal>}
    {deleteTarget && <Modal title="حذف ملف الموظف؟" description={`${deleteTarget.name} · ${deleteTarget.id}`} onClose={() => setDeleteTarget(null)}><p className="confirmation-copy">سيُحذف ملف الموظف ويُلغى دوره في النظام. حساب تسجيل الدخول وسجلات الحضور والإجازات السابقة ستبقى كما هي.</p><div className="modal-actions"><Button variant="secondary" onClick={() => setDeleteTarget(null)}>إلغاء</Button><Button variant="danger" onClick={() => void deleteEmployee()}><Trash2 size={15} />حذف الملف</Button></div></Modal>}
    {removeDepartmentTarget && <Modal title="إزالة الموظف من القسم؟" description={`${removeDepartmentTarget.name} · ${removeDepartmentTarget.id}`} onClose={() => { if (!departmentBusy) setRemoveDepartmentTarget(null) }}><p className="confirmation-copy">سيبقى ملف الموظف وحسابه وسجل حضوره محفوظاً، وسيُزال إسناده إلى القسم الحالي فقط.</p><div className="modal-actions"><Button variant="secondary" disabled={departmentBusy} onClick={() => setRemoveDepartmentTarget(null)}>إلغاء</Button><Button variant="danger" disabled={departmentBusy} onClick={() => void removeFromDepartment()}><UserMinus size={15} />{departmentBusy ? 'جارٍ الحفظ…' : 'إزالة من القسم'}</Button></div></Modal>}
    {resetTarget && <Modal title="إعادة تعيين جهاز الموظف؟" description={`${resetTarget.name} · ${resetTarget.id}`} onClose={() => setResetTarget(null)}><p className="confirmation-copy">سيُسمح للجهاز المستخدم في تسجيل الدخول التالي بأن يصبح الجهاز المسجل لهذا الحساب. لا يغيّر هذا بيانات الحضور.</p><div className="modal-actions"><Button variant="secondary" onClick={() => setResetTarget(null)}>إلغاء</Button><Button onClick={() => void resetDevice()}><RotateCcw size={15} />إعادة تعيين الجهاز</Button></div></Modal>}
  </>
}

export function EmployeeDetailsPage() {
  const { employeeId = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { session } = useAuthSession()
  const [employee, setEmployee] = useState<Employee | null>((location.state as { employee?: Employee } | null)?.employee ?? null)
  const [shifts, setShifts] = useState<WorkShift[]>([])
  const [weeklyOffDays, setWeeklyOffDays] = useState<number[]>(employee?.weeklyOffDays ?? [])
  const [monthlyOffDates, setMonthlyOffDates] = useState<string[]>(employee?.monthlyOffDates ?? [])
  const [monthlyDate, setMonthlyDate] = useState('')
  const [shiftId, setShiftId] = useState(employee?.shiftId ?? '')
  const [attendance, setAttendance] = useState<Attendance[]>([])
  const [notice, setNotice] = useState('')
  const canManage = session?.role === 'owner' || session?.role === 'manager'
  useEffect(() => {
    let active = true
    Promise.all([employeeService.getEmployee(decodeURIComponent(employeeId)), shiftService.getShifts()]).then(([result, shiftResult]) => {
      if (!active) return
      if (result.error) setNotice(result.error.message)
      else if (result.data) {
        setEmployee(result.data); setWeeklyOffDays(result.data.weeklyOffDays ?? []); setMonthlyOffDates(result.data.monthlyOffDates ?? []); setShiftId(result.data.shiftId ?? '')
        const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date())
        const start = new Date(`${today}T00:00:00Z`); start.setUTCDate(start.getUTCDate() - 29)
        attendanceService.getAttendance({ employeeId: result.data.id, from: start.toISOString().slice(0, 10), to: today }).then(rows => { if (active) setAttendance(rows.data ?? []) })
      }
      if (shiftResult.error) setNotice(shiftResult.error.message); else setShifts(shiftResult.data ?? [])
    })
    return () => { active = false }
  }, [employeeId])
  const saveSchedule = async () => {
    if (!employee) return
    const result = await employeeService.saveSchedule(employee.id, { weeklyOffDays, monthlyOffDates, shiftId })
    setNotice(result.error?.message ?? 'تم حفظ أيام الراحة والشيفت للموظف.')
  }
  const promote = async () => {
    if (!employee) return
    const result = await employeeService.promoteToModerator(employee.id)
    setNotice(result.error?.message ?? 'تمت ترقية الموظف إلى مشرف.')
  }
  const toggleWeekly = (day: number) => setWeeklyOffDays(current => current.includes(day) ? current.filter(value => value !== day) : [...current, day].sort())
  return <>
    <PageHeading eyebrow="ملف الموظف" title={employee?.name ?? 'تفاصيل الموظف'} description={employee ? `الرقم الوظيفي ${employee.id} · ${employee.department || 'القسم غير محدد'}` : `رقم الموظف: ${decodeURIComponent(employeeId)}`} actions={<Button variant="secondary" onClick={() => navigate('/admin/employees')}><Users size={15} />العودة إلى الموظفين</Button>} />
    {notice && <InlineNotice>{notice}</InlineNotice>}
    {employee ? <div className="profile-layout"><section className="panel profile-card"><div className="profile-hero"><div className="profile-large-avatar">{employee.name.slice(0,1)}</div><div><div className="eyebrow">بيانات الموظف</div><h2>{employee.name}</h2><p>{employee.email || 'لا يوجد بريد إلكتروني مسجل'}</p></div></div><div className="detail-list profile-details"><div><span>الرقم الوظيفي</span><strong>{employee.id}</strong></div><div><span>القسم</span><strong>{employee.department || '—'}</strong></div><div><span>حالة الحساب</span><StatusBadge status={employee.active ? 'approved' : 'rejected'}>{employee.active ? 'نشط' : 'غير نشط'}</StatusBadge></div><div><span>الجهاز</span><StatusBadge status={employee.device === 'assigned' ? 'approved' : 'pending'}>{employee.device === 'assigned' ? 'مُعيّن' : employee.device === 'unassigned' ? 'غير مُعيّن' : 'غير متاح'}</StatusBadge></div></div>{canManage && <Button variant="secondary" disabled={!employee.accountUid} onClick={() => void promote()}>ترقية إلى مشرف</Button>}</section>
      <section className="panel schedule-editor"><div className="panel-heading"><div><h2>أيام العمل والراحة</h2><p>الراحة الأسبوعية وتواريخ الاستثناء لهذا الشهر</p></div><CalendarDays size={18} /></div><div className="weekday-select">{['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'].map((day, index) => <label key={day}><input type="checkbox" checked={weeklyOffDays.includes(index)} disabled={!canManage} onChange={() => toggleWeekly(index)} />{day}</label>)}</div><div className="monthly-off-picker"><FormField label="أضف يوم راحة شهرياً"><input type="date" value={monthlyDate} onChange={event => setMonthlyDate(event.target.value)} disabled={!canManage} /></FormField><Button type="button" variant="secondary" disabled={!monthlyDate || !canManage} onClick={() => { setMonthlyOffDates(items => [...new Set([...items, monthlyDate])].sort()); setMonthlyDate('') }}>إضافة التاريخ</Button></div><div className="off-date-chips">{monthlyOffDates.map(date => <button key={date} disabled={!canManage} onClick={() => setMonthlyOffDates(items => items.filter(item => item !== date))}>{date} ×</button>)}</div><FormField label="الشيفت"><select value={shiftId} disabled={!canManage} onChange={event => setShiftId(event.target.value)}><option value="">بدون شيفت معيّن</option>{shifts.filter(item => item.active).map(item => <option value={item.id} key={item.id}>{item.name === 'morning' ? 'صباحية' : item.name === 'evening' ? 'مسائية' : 'ليلية'}</option>)}</select></FormField>{canManage && <Button onClick={() => void saveSchedule()}>حفظ جدول الموظف</Button>}</section>
      <section className="panel employee-history-table detail-attendance"><div className="panel-heading"><div><h2>سجل الحضور</h2><p>آخر سجلات الشهر</p></div></div>{attendance.length ? <div className="table-scroll"><table><thead><tr><th>التاريخ</th><th>الحضور</th><th>الانصراف</th><th>الحالة</th><th>نوع اليوم</th></tr></thead><tbody>{attendance.map(row => <tr key={row.id}><td>{row.date}</td><td>{row.checkIn ?? '—'}</td><td>{row.checkOut ?? '—'}</td><td><StatusBadge status={row.status} /></td><td>{row.overtime ? 'عمل إضافي في يوم راحة' : row.arrivalClassification === 'early' ? 'حضور مبكر' : row.arrivalClassification === 'late' ? 'متأخر' : 'يوم عمل'}</td></tr>)}</tbody></table></div> : <EmptyState title="لا توجد سجلات حضور" description="ستظهر سجلات الموظف عند توفرها." icon="records" />}</section></div> : <div className="panel empty-panel"><EmptyState title="بيانات الموظف غير متاحة" description="لم يُعثر على ملف لهذا الرقم الوظيفي." icon="records" action={<Button variant="secondary" onClick={() => navigate('/admin/employees')}>العودة إلى الموظفين</Button>} /></div>}
  </>
}

export function AccessManagementPage() {
  const [moderators, setModerators] = useState<ModeratorAccess[]>([])
  const [draftEmail, setDraftEmail] = useState('')
  const [draftUid, setDraftUid] = useState('')
  const [dialog, setDialog] = useState(false)
  const [notice, setNotice] = useState('')
  const [managerEmail, setManagerEmail] = useState('')
  const [managerUid, setManagerUid] = useState('')
  const [managerNotice, setManagerNotice] = useState('')
  const { session } = useAuthSession()
  const authenticatedEmail = session?.email ?? null
  const canManage = canGrantModeratorAccess(authenticatedEmail, session?.role)
  useEffect(() => {
    if (!canManage) return
    let active = true
    accessService.getModerators().then(result => {
      if (!active) return
      if (result.error) setNotice(result.error.message)
      else setModerators(result.data ?? [])
    })
    return () => { active = false }
  }, [canManage])
  const openInvite = () => {
    if (!canManage) { setNotice('يلزم حساب مالك أو مدير مخوّل لمنح صلاحيات المشرف.'); return }
    setDraftEmail(''); setDraftUid(''); setDialog(true)
  }
  const grantAccess = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!canGrantModeratorAccess(authenticatedEmail, session?.role)) { setNotice('رفضت الواجهة الإجراء: يلزم حساب مالك أو مدير مخوّل.'); return }
    const result = await accessService.grantModeratorAccess(draftEmail.trim(), draftUid.trim())
    if (result.error) setNotice(result.error.message)
    else if (result.data) { setModerators(list => [...list, result.data!]); setDialog(false); setNotice('تم تحديث قائمة المشرفين من الخدمة.') }
  }
  const revoke = async (moderator: ModeratorAccess) => {
    if (!canGrantModeratorAccess(authenticatedEmail, session?.role)) { setNotice('رفضت الواجهة الإجراء: يلزم حساب مالك أو مدير مخوّل.'); return }
    const result = await accessService.revokeModeratorAccess(moderator.id)
    if (result.error) setNotice(result.error.message)
    else setModerators(list => list.map(item => item.id === moderator.id ? { ...item, status: 'revoked' } : item))
  }
  const appointManager = async (event: React.FormEvent) => {
    event.preventDefault()
    const result = await managerService.grantManagerAccess(managerEmail.trim(), managerUid.trim())
    setManagerNotice(result.error?.message ?? 'تم منح صلاحية المدير.')
    if (!result.error) { setManagerEmail(''); setManagerUid('') }
  }
  return <>
    <PageHeading eyebrow="إدارة الأدوار" title="صلاحيات المديرين والمشرفين" description="المالك يعيّن المديرين؛ والمالك أو المدير يضيفان المشرفين." actions={canManage && <Button onClick={openInvite}><UserPlus size={16} />منح وصول لمشرف</Button>} />
    {notice && <InlineNotice onClose={() => setNotice('')}>{notice}</InlineNotice>}
    <section className="panel owner-card"><div className="owner-icon"><ShieldCheck size={19} /></div><div className="owner-copy"><span>مالك النظام الوحيد</span><strong>{MODERATOR_OWNER_EMAIL}</strong><small>المالك وحده يعيّن المديرين؛ والمالك أو المدير يعيّنان المشرفين</small></div><StatusBadge status={canManage ? 'approved' : 'pending'}>{canManage ? 'تم التحقق' : 'يتطلب مصادقة'}</StatusBadge></section>
    <div className="access-layout"><section className="panel access-list"><div className="panel-heading"><div><h2>حسابات المشرفين</h2><p>الوصول الذي يمنحه مالك النظام</p></div><span className="count-pill">{moderators.filter(item => item.status === 'active').length} نشط</span></div>{moderators.length === 0 ? <EmptyState title="لا يوجد مشرفون مُضافون" description="ستظهر الحسابات بعد اعتمادها من المالك عبر خدمة الوصول." icon="records" action={<Button variant="secondary" onClick={openInvite}><UserPlus size={15} />إضافة مشرف</Button>} /> : <div className="moderator-list">{moderators.map(moderator => <div className="moderator-row" key={moderator.id}><span className="moderator-avatar"><Users size={16} /></span><div><strong>{moderator.email}</strong><small>{moderator.grantedAt ?? 'تاريخ المنح غير متاح'}</small></div><StatusBadge status={moderator.status === 'active' ? 'approved' : moderator.status === 'revoked' ? 'rejected' : 'pending'}>{moderator.status === 'active' ? 'نشط' : moderator.status === 'revoked' ? 'مُلغى' : 'قيد المراجعة'}</StatusBadge>{moderator.status === 'active' && <button className="text-action" onClick={() => void revoke(moderator)}>سحب الوصول</button>}</div>)}</div>}</section>
      <section className="panel access-policy"><div className="panel-heading"><div><h2>سياسة الوصول</h2><p>صلاحيات منفصلة للمشرف والموظف</p></div><ShieldCheck size={17} className="muted-icon" /></div><div className="policy-step"><span>١</span><div><strong>المالك يمنح صلاحية المشرف</strong><small>يُسمح بذلك فقط عند إثبات البريد أعلاه عبر المصادقة.</small></div></div><div className="policy-step"><span>٢</span><div><strong>المشرف يدير مساحة النظام</strong><small>إدارة الموظفين والحضور والإجازات والتقارير.</small></div></div><div className="policy-step"><span>٣</span><div><strong>الموظف يرى مساحته فقط</strong><small>لا يمكنه تعديل سجل الحضور أو منح صلاحيات.</small></div></div><div className="form-callout"><CircleAlert size={15} />التحقق في الواجهة ليس حماية. يجب على API التحقق من هوية المالك عند كل منح أو سحب.</div></section></div>
    {session?.role === 'owner' && <section className="panel manager-access-panel"><div className="panel-heading"><div><h2>تعيين مدير</h2><p>إضافة مدير تتطلب البريد ومعرّف حسابه الموجود.</p></div><ShieldCheck size={18} /></div>{managerNotice && <InlineNotice>{managerNotice}</InlineNotice>}<form className="manager-access-form" onSubmit={appointManager}><FormField label="البريد الإلكتروني"><input type="email" required value={managerEmail} onChange={event => setManagerEmail(event.target.value)} /></FormField><FormField label="معرّف الحساب"><input required value={managerUid} onChange={event => setManagerUid(event.target.value)} /></FormField><Button type="submit">تعيين مدير</Button></form></section>}
    {dialog && <Modal title="منح وصول لمشرف" description="أدخل بيانات حساب تسجيل الدخول الموجود." onClose={() => setDialog(false)}><form className="modal-form" onSubmit={grantAccess}><FormField label="البريد الإلكتروني للمشرف"><input type="email" required value={draftEmail} onChange={e => setDraftEmail(e.target.value)} placeholder="moderator@company.com" /></FormField><FormField label="معرّف الحساب"><input required value={draftUid} onChange={e => setDraftUid(e.target.value)} placeholder="معرّف الحساب من إعدادات المستخدمين" /></FormField><div className="form-callout"><ShieldCheck size={15} />تأكد من مطابقة البريد ومعرّف الحساب قبل منح الصلاحية.</div><div className="modal-actions"><Button type="button" variant="secondary" onClick={() => setDialog(false)}>إلغاء</Button><Button type="submit">منح الصلاحية</Button></div></form></Modal>}
  </>
}

type AttendanceDraft = { employeeId: string; employeeName: string; date: string; checkIn: string; checkOut: string; status: AttendanceStatus; gps: 'verified' | 'unverified' | 'unavailable' }
const blankAttendance: AttendanceDraft = { employeeId: '', employeeName: '', date: '', checkIn: '', checkOut: '', status: 'present', gps: 'unavailable' }
export function AttendancePage() {
  const { session } = useAuthSession()
  const requiresSecondModerator = session?.role === 'moderator'
  const [records, setRecords] = useState<Attendance[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [shifts, setShifts] = useState<WorkShift[]>([])
  const [audit, setAudit] = useState<AuditEntry[]>([])
  const [date, setDate] = useState(cairoToday)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [shiftFilter, setShiftFilter] = useState('')
  const [view, setView] = useState<'table' | 'calendar' | 'audit'>('table')
  const [month, setMonth] = useState(new Date())
  const [editor, setEditor] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [draft, setDraft] = useState<AttendanceDraft>(blankAttendance)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    let active = true
    Promise.all([employeeService.getEmployees(), shiftService.getShifts()]).then(([employeeResult, shiftResult]) => {
      if (!active) return
      if (employeeResult.error || shiftResult.error) setNotice(employeeResult.error?.message ?? shiftResult.error?.message ?? '')
      setEmployees(employeeResult.data ?? [])
      setShifts(shiftResult.data ?? [])
    })
    return () => { active = false }
  }, [])
  useEffect(() => {
    let active = true
    const monthStart = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-01`
    const lastDay = new Date(Date.UTC(month.getFullYear(), month.getMonth() + 1, 0)).getUTCDate()
    const monthEnd = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`
    const from = view === 'table' && date ? date : monthStart
    const to = view === 'table' && date ? date : monthEnd
    Promise.all([attendanceService.getAttendance({ from, to }), attendanceService.getAbsenceReport({ from, to })]).then(([result, absences]) => {
      if (!active) return
      if (result.error) setNotice(result.error.message)
      if (absences.error && absences.error.code !== 'WEEKLY_RULES_NOT_CONFIGURED') setNotice(absences.error.message)
      else if (absences.error) setNotice(absences.error.message)
      setRecords([...(result.data ?? []), ...(absences.data ?? [])])
    })
    return () => { active = false }
  }, [date, month, view])
  useEffect(() => {
    if (view !== 'audit') return
    let active = true
    auditService.getHistory().then(result => {
      if (!active) return
      if (result.error) setNotice(result.error.message)
      else setAudit(result.data ?? [])
    })
    return () => { active = false }
  }, [view])
  const employeeById = new Map(employees.map(employee => [employee.id, employee]))
  const shiftById = new Map(shifts.map(shift => [shift.id, shift]))
  const assignedShiftId = (record: Attendance) => employeeById.get(record.employeeId)?.shiftId ?? ''
  const shiftName = (id: string) => {
    const shift = shiftById.get(id)
    return shift ? shiftLabels[shift.name] : id ? (shiftLabels[id as WorkShift['name']] ?? 'شيفت آخر') : 'بدون شيفت'
  }
  const filtered = records.filter(r => (!date || r.date === date) && (!status || r.status === status)
    && (!shiftFilter || (shiftFilter === '__unassigned' ? !assignedShiftId(r) : assignedShiftId(r) === shiftFilter))
    && `${r.employeeName} ${r.employeeId}`.toLowerCase().includes(query.toLowerCase()))
  const shiftGroups = [...new Set(filtered.map(assignedShiftId))]
    .sort((a, b) => (['morning', 'evening', 'night', ''].indexOf(a) < 0 ? 99 : ['morning', 'evening', 'night', ''].indexOf(a))
      - (['morning', 'evening', 'night', ''].indexOf(b) < 0 ? 99 : ['morning', 'evening', 'night', ''].indexOf(b)))
    .map(id => ({ id, label: shiftName(id), rows: filtered.filter(record => assignedShiftId(record) === id) }))
  const marks = Object.fromEntries(records.map(r => [r.date, r.status]))
  const submitDraft = (event: React.FormEvent<HTMLFormElement>) => { event.preventDefault(); const formDate = String(new FormData(event.currentTarget).get('date') ?? ''); if (formDate) setDraft(current => ({ ...current, date: formDate })); setConfirm(true) }
  const saveDraft = async () => {
    const existing = records.find(r => r.employeeId === draft.employeeId && r.date === draft.date)
    const record: Attendance = { id: existing?.id ?? '', employeeId: draft.employeeId, employeeName: draft.employeeName, date: draft.date, checkIn: draft.checkIn || undefined, checkOut: draft.checkOut || undefined, status: draft.status, gpsVerified: draft.gps === 'verified' ? true : draft.gps === 'unverified' ? false : null }
    if ((record.status === 'present' || record.status === 'late') && (!record.checkIn || !record.checkOut)) {
      setNotice('يلزم إدخال وقتي الحضور والانصراف حتى يُحتسب اليوم يوماً مكتملاً.')
      setConfirm(false)
      return
    }
    const result = requiresSecondModerator
      ? await employeeRequestService.requestAttendanceCorrection({
        employeeCode: record.employeeId, workDate: record.date,
        checkInAt: record.checkIn ? new Date(`${record.date}T${record.checkIn}:00`).toISOString() : null,
        checkOutAt: record.checkOut ? new Date(`${record.date}T${record.checkOut}:00`).toISOString() : null,
        status: record.status, notes: 'تعديل سجل من صفحة إدارة الحضور',
      })
      : await attendanceService.updateAttendance(record.id, record)
    if (result.error) { setNotice(result.error.message); setConfirm(false); return }
    if (!requiresSecondModerator && result.data) setRecords(list => existing ? list.map(item => item.id === result.data!.id ? result.data! : item) : [result.data!, ...list])
    setConfirm(false); setEditor(false); setDraft(blankAttendance); setNotice(requiresSecondModerator ? 'أُرسل تعديل الحضور للمراجعة. موافقتك مسجلة، وينتظر موافقة مشرف آخر.' : 'تم حفظ تعديل الحضور وسُجل التغيير في سجل التدقيق.')
  }
  const editRow = (record: Attendance) => { setDraft({ employeeId: record.employeeId, employeeName: record.employeeName, date: record.date, checkIn: record.checkIn ?? '', checkOut: record.checkOut ?? '', status: record.status, gps: record.gpsVerified === null ? 'unavailable' : record.gpsVerified ? 'verified' : 'unverified' }); setEditor(true) }
  const exportPending = () => records.length ? downloadAttendanceCsv(filtered, date || `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`) : setNotice('لا توجد سجلات حضور لتصديرها.')
  return <>
    <PageHeading eyebrow="السجلات اليومية" title="إدارة الحضور" description="راجع الحضور اليومي، عدّل السجلات، وتابع سجل التغييرات." actions={<><Button variant="secondary" onClick={exportPending}><Download size={16} />تصدير التقرير</Button><Button onClick={() => { setDraft(blankAttendance); setEditor(true) }}><Plus size={16} />سجل / تعديل</Button></>} />
    <div className="filter-panel panel"><div className="search-box"><Search size={16} /><input aria-label="بحث الموظف" placeholder="اسم الموظف أو رقمه" value={query} onChange={e => setQuery(e.target.value)} /></div><label className="compact-filter"><span>التاريخ</span><input type="date" value={date} onChange={e => setDate(e.target.value)} /></label><label className="compact-filter"><span>الحالة</span><select value={status} onChange={e => setStatus(e.target.value)}><option value="">كل الحالات</option>{statusChoices.map(s => <option value={s.id} key={s.id}>{s.label}</option>)}</select></label><label className="compact-filter"><span>الشيفت</span><select value={shiftFilter} onChange={e => setShiftFilter(e.target.value)}><option value="">كل الشيفتات</option>{shifts.map(shift => <option value={shift.id} key={shift.id}>{shiftLabels[shift.name]}</option>)}<option value="__unassigned">بدون شيفت</option></select></label><div className="view-tabs"><button className={view === 'table' ? 'selected' : ''} onClick={() => setView('table')}>يومي</button><button className={view === 'calendar' ? 'selected' : ''} onClick={() => setView('calendar')}>التقويم</button><button className={view === 'audit' ? 'selected' : ''} onClick={() => setView('audit')}>سجل التعديلات</button></div></div>
    {notice && <InlineNotice onClose={() => setNotice('')}>{notice}</InlineNotice>}
    {view === 'table' && (shiftGroups.length ? <div className="attendance-shift-groups">{shiftGroups.map(group => {
      const checkedIn = group.rows.filter(row => row.status === 'present' || row.status === 'late').length
      const checkedOut = group.rows.filter(row => Boolean(row.checkOut)).length
      const absent = group.rows.filter(row => row.status === 'absent').length
      return <section className="panel attendance-shift-panel" key={group.id || 'unassigned'}>
        <div className="attendance-shift-heading"><div><div className="attendance-shift-title"><Clock3 size={17} /><h2>شيفت {group.label}</h2></div><small>{group.rows.length} سجل في {date || 'التاريخ المحدد'}</small></div><div className="attendance-shift-stats"><span>حضور {checkedIn}</span><span>انصراف {checkedOut}</span><span>غياب مسجل {absent}</span></div></div>
        <div className="table-scroll"><table><thead><tr><th>الموظف</th><th>التاريخ</th><th>الحضور</th><th>الانصراف</th><th>الحالة</th><th>تحقق GPS</th><th></th></tr></thead><tbody>{group.rows.map(r => <tr key={r.id}><td><strong>{r.employeeName}</strong><small className="table-subline">{r.employeeId}</small></td><td>{r.date}</td><td>{r.checkIn ?? '—'}</td><td>{r.checkOut ?? '—'}</td><td><StatusBadge status={r.status} /></td><td><StatusBadge status={r.gpsVerified === true ? 'approved' : r.gpsVerified === false ? 'rejected' : 'pending'}>{r.gpsVerified === true ? 'تم التحقق' : r.gpsVerified === false ? 'لم يتم التحقق' : 'غير متاح'}</StatusBadge></td><td><button className="icon-button" title="تعديل السجل" onClick={() => editRow(r)}><Pencil size={15} /></button></td></tr>)}</tbody></table></div>
        <div className="table-foot">{group.rows.length} سجل · {group.label}</div>
      </section>
    })}</div> : <div className="panel empty-panel"><EmptyState title="لا توجد سجلات لهذا التاريخ" description="عند اختيار يوم، ستظهر سجلات الموظفين مجمعة حسب الشيفت المعيّن لهم." icon="records" action={<Button variant="secondary" onClick={() => { setDraft({ ...blankAttendance, date }); setEditor(true) }}><Plus size={16} />فتح محرر السجل</Button>} /></div>)}
    {view === 'calendar' && <MonthCalendar month={month} onMonthChange={setMonth} marks={marks} />}
    {view === 'audit' && (audit.length ? <div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>السجل</th><th>التعديل</th><th>وقت التعديل</th><th>الجهة</th></tr></thead><tbody>{audit.map(a => <tr key={a.id}><td>{a.recordLabel}</td><td>{a.summary}</td><td>{a.changedAt}</td><td>المشرف الحالي</td></tr>)}</tbody></table></div></div> : <div className="panel empty-panel"><EmptyState title="سجل التعديلات فارغ" description="ستُعرض هنا تعديلات المشرفين مع وقت التغيير وملخصه." icon="records" /></div>)}
    {editor && <Modal title="محرر سجل الحضور" description="أدخل بيانات السجل. سيُطلب تأكيد قبل تحديث العرض المحلي." onClose={() => setEditor(false)}>
      <form className="modal-form" onSubmit={submitDraft}><FormField label="اسم الموظف"><input required value={draft.employeeName} onChange={e => setDraft({ ...draft, employeeName: e.target.value })} placeholder="يُملأ من سجل الموظف" /></FormField><FormField label="الرقم الوظيفي"><input required value={draft.employeeId} onChange={e => setDraft({ ...draft, employeeId: e.target.value })} placeholder="رقم الموظف" /></FormField><FormField label="التاريخ"><input required name="date" type="date" value={draft.date} onChange={e => setDraft({ ...draft, date: e.target.value })} /></FormField><FormField label="وقت الحضور"><input type="time" value={draft.checkIn} onChange={e => setDraft({ ...draft, checkIn: e.target.value })} /></FormField><FormField label="وقت الانصراف"><input type="time" value={draft.checkOut} onChange={e => setDraft({ ...draft, checkOut: e.target.value })} /></FormField><FormField label="الحالة"><select value={draft.status} onChange={e => setDraft({ ...draft, status: e.target.value as AttendanceStatus })}>{statusChoices.map(s => <option value={s.id} key={s.id}>{s.label}</option>)}</select></FormField><FormField label="حالة التحقق الجغرافي"><select value={draft.gps} onChange={e => setDraft({ ...draft, gps: e.target.value as AttendanceDraft['gps'] })}><option value="unavailable">غير متاح</option><option value="verified">تم التحقق (واجهة)</option><option value="unverified">لم يتم التحقق</option></select></FormField><div className="form-callout"><ShieldCheck size={16} />مؤشر GPS للعرض فقط، ولا يمثل تحققاً أمنياً فعلياً.</div><div className="modal-actions"><Button type="button" variant="secondary" onClick={() => setEditor(false)}>إلغاء</Button><Button type="submit">متابعة</Button></div></form>
    </Modal>}
    {confirm && <Modal title={requiresSecondModerator ? 'إرسال تعديل للمراجعة' : 'تأكيد تعديل السجل'} description="راجع التغيير قبل إرساله." onClose={() => setConfirm(false)}><div className="confirm-summary"><span>الموظف</span><strong>{draft.employeeName} · {draft.employeeId}</strong><span>التاريخ والحالة</span><strong>{draft.date || '—'} · {statusChoices.find(s => s.id === draft.status)?.label}</strong></div><div className="form-callout"><CircleAlert size={16} />{requiresSecondModerator ? 'تُسجل موافقتك الأولى الآن؛ لن يتغير سجل الحضور حتى يوافق مشرف آخر.' : 'سيُحفظ التعديل وتُسجّل القيمة السابقة والجديدة في سجل التدقيق.'}</div><div className="modal-actions"><Button variant="secondary" onClick={() => setConfirm(false)}>العودة للتعديل</Button><Button onClick={() => void saveDraft()}>{requiresSecondModerator ? 'إرسال الطلب' : 'تأكيد الحفظ'}</Button></div></Modal>}
  </>
}

type VacationDraft = { employeeName: string; employeeId: string; type: string; startDate: string; endDate: string; notes: string }
const blankVacation: VacationDraft = { employeeName: '', employeeId: '', type: '', startDate: '', endDate: '', notes: '' }
const vacationDays = (start: string, end: string) => start && end ? Math.max(0, Math.floor((new Date(`${end}T00:00:00`).getTime() - new Date(`${start}T00:00:00`).getTime()) / 86400000) + 1) : 0
export function VacationsPage() {
  const [items, setItems] = useState<Vacation[]>([])
  const [dialog, setDialog] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState(blankVacation)
  const [filter, setFilter] = useState('')
  const [notice, setNotice] = useState('')
  const [confirm, setConfirm] = useState<Vacation | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Vacation | null>(null)
  useEffect(() => {
    let active = true
    vacationService.getVacations().then(result => {
      if (!active) return
      if (result.error) setNotice(result.error.message)
      else setItems(result.data ?? [])
    })
    return () => { active = false }
  }, [])
  const filtered = items.filter(i => !filter || i.status === filter)
  const openNew = () => { setEditingId(null); setDraft(blankVacation); setDialog(true) }
  const openEdit = (item: Vacation) => { setEditingId(item.id); setDraft({ employeeName: item.employeeName, employeeId: item.employeeId, type: item.type, startDate: item.startDate, endDate: item.endDate, notes: item.notes ?? '' }); setDialog(true) }
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (draft.endDate < draft.startDate) return
    const result = editingId
      ? await vacationService.updateVacation(editingId, { type: draft.type, startDate: draft.startDate, endDate: draft.endDate, notes: draft.notes })
      : await vacationService.createVacation({ ...draft, totalDays: vacationDays(draft.startDate, draft.endDate) })
    if (result.error) { setNotice(result.error.message); return }
    if (result.data) setItems(list => editingId ? list.map(item => item.id === result.data!.id ? result.data! : item) : [result.data!, ...list])
    setDraft(blankVacation); setDialog(false); setNotice('تم حفظ طلب الإجازة.')
  }
  const decide = async (item: Vacation, approved: boolean) => {
    const result = approved ? await vacationService.approveVacation(item.id) : await vacationService.rejectVacation(item.id)
    if (result.error) { setNotice(result.error.message); setConfirm(null); return }
    if (result.data) setItems(list => list.map(v => v.id === item.id ? result.data! : v))
    setConfirm(null)
    setNotice(approved && result.data?.status === 'pending'
      ? `تم تسجيل موافقة واحدة. يلزم مشرف ثانٍ لاعتماد الإجازة (${result.data.approvals?.length ?? 1}/٢).`
      : `تم ${approved ? 'اعتماد' : 'رفض'} طلب الإجازة.`)
  }
  const deleteRequest = async () => {
    if (!deleteTarget) return
    const result = await vacationService.deleteVacation(deleteTarget.id)
    if (result.error) { setNotice(result.error.message); setDeleteTarget(null); return }
    setItems(list => list.filter(item => item.id !== deleteTarget.id))
    setNotice('تم حذف طلب الإجازة وتسجيل التغيير في سجل التدقيق.')
    setDeleteTarget(null)
  }
  return <>
    <PageHeading eyebrow="الغياب المخطط" title="إدارة الإجازات" description="راجع الطلبات، وأدر الموافقات وسجل الإجازات." actions={<Button onClick={openNew}><Plus size={16} />إنشاء طلب إجازة</Button>} />
    <div className="vacation-policy panel"><CalendarDays size={18} /><span>الطلبات المعتمدة لا تُحتسب غياباً. أيام الإجازات تُعرض كما أدخلها المسؤول.</span><span className="policy-separator" /><span>{items.length} طلب محفوظ</span></div>
    <div className="toolbar panel"><div className="filter-title"><Filter size={16} /><strong>تصفية الطلبات</strong></div><div className="toolbar-filters"><select aria-label="حالة الموافقة" value={filter} onChange={e => setFilter(e.target.value)}><option value="">كل الحالات</option><option value="pending">قيد المراجعة</option><option value="approved">معتمدة</option><option value="rejected">مرفوضة</option></select></div><div className="toolbar-spacer" /></div>
    {notice && <InlineNotice onClose={() => setNotice('')}>{notice}</InlineNotice>}
    {filtered.length === 0 ? <div className="panel empty-panel"><EmptyState title="لا توجد طلبات إجازة" description="طلبات الإجازة ستظهر هنا بعد إدخالها من مسؤول أو وصولها من الموظفين." icon="records" action={<Button variant="secondary" onClick={openNew}><Plus size={16} />إضافة طلب</Button>} /></div> : <div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>الموظف</th><th>نوع الإجازة</th><th>من</th><th>إلى</th><th>إجمالي الأيام</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>{filtered.map(item => <tr key={item.id}><td><strong>{item.employeeName}</strong><small className="table-subline">{item.employeeId}</small></td><td>{item.type}</td><td>{item.startDate}</td><td>{item.endDate}</td><td>{item.totalDays}</td><td><StatusBadge status={item.status} /></td><td><div className="row-actions"><button className="icon-button" title="تعديل الطلب" onClick={() => openEdit(item)}><Pencil size={15} /></button>{item.status === 'pending' && <button className="text-action" onClick={() => setConfirm(item)}>مراجعة</button>}<button className="icon-button" title="حذف الطلب" aria-label={`حذف طلب ${item.employeeName}`} onClick={() => setDeleteTarget(item)}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div></div>}
    <section className="panel history-panel"><div className="panel-heading"><div><h2>سجل الإجازات</h2><p>الطلبات المعتمدة والمرفوضة</p></div><CalendarRange size={18} className="muted-icon" /></div>{items.some(i => i.status !== 'pending') ? <div className="history-strip">{items.filter(i => i.status !== 'pending').map(i => <div key={i.id}><StatusBadge status={i.status} /><strong>{i.employeeName}</strong><span>{i.type} · {i.startDate} — {i.endDate}</span></div>)}</div> : <EmptyState title="لا يوجد سجل سابق" description="ستظهر القرارات السابقة هنا بعد مراجعة الطلبات." icon="records" />}</section>
    {dialog && <Modal title={editingId ? 'تعديل طلب الإجازة' : 'إنشاء طلب إجازة'} description="أدخل التفاصيل كما وردت من الموظف." onClose={() => setDialog(false)}><form className="modal-form" onSubmit={submit}><FormField label="اسم الموظف"><input required value={draft.employeeName} onChange={e => setDraft({ ...draft, employeeName: e.target.value })} /></FormField><FormField label="الرقم الوظيفي"><input required value={draft.employeeId} onChange={e => setDraft({ ...draft, employeeId: e.target.value })} /></FormField><FormField label="نوع الإجازة"><input required value={draft.type} onChange={e => setDraft({ ...draft, type: e.target.value })} placeholder="سنوية، مرضية، ..." /></FormField><FormField label="تاريخ البداية"><input required type="date" value={draft.startDate} onChange={e => setDraft({ ...draft, startDate: e.target.value })} /></FormField><FormField label="تاريخ النهاية"><input required type="date" min={draft.startDate} value={draft.endDate} onChange={e => setDraft({ ...draft, endDate: e.target.value })} /></FormField><FormField label="ملاحظات"><textarea rows={2} value={draft.notes} onChange={e => setDraft({ ...draft, notes: e.target.value })} /></FormField><div className="form-callout"><CalendarDays size={15} />إجمالي الأيام التقويمي: {vacationDays(draft.startDate, draft.endDate) || '—'}</div><div className="modal-actions"><Button type="button" variant="secondary" onClick={() => setDialog(false)}>إلغاء</Button><Button type="submit">{editingId ? 'حفظ التعديلات' : 'إضافة الطلب'}</Button></div></form></Modal>}
    {confirm && <Modal title="مراجعة طلب الإجازة" description={`${confirm.employeeName} · ${confirm.type} · ${confirm.totalDays} يوم`} onClose={() => setConfirm(null)}><p className="confirmation-copy">سيُحفظ القرار ويُضاف إلى سجل التدقيق.</p><div className="modal-actions"><Button variant="secondary" onClick={() => void decide(confirm, false)}>رفض الطلب</Button><Button onClick={() => void decide(confirm, true)}><Check size={15} />اعتماد الطلب</Button></div></Modal>}
    {deleteTarget && <Modal title="حذف طلب الإجازة؟" description={`${deleteTarget.employeeName} · ${deleteTarget.type} · ${deleteTarget.startDate} — ${deleteTarget.endDate}`} onClose={() => setDeleteTarget(null)}><p className="confirmation-copy">سيُحذف الطلب ويُسجل الحذف في سجل التدقيق.</p><div className="modal-actions"><Button variant="secondary" onClick={() => setDeleteTarget(null)}>إلغاء</Button><Button variant="danger" onClick={() => void deleteRequest()}><Trash2 size={15} />حذف الطلب</Button></div></Modal>}
  </>
}

type HolidayDraft = Omit<OfficialHoliday, 'id'>
const blankHoliday: HolidayDraft = { name: '', date: '', category: 'national', announcementSource: '', sourceUrl: '', confirmed: false, notes: '' }
export function HolidaysPage() {
  const [items, setItems] = useState<OfficialHoliday[]>([])
  const [dialog, setDialog] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<HolidayDraft>(blankHoliday)
  const [month, setMonth] = useState(new Date())
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [weeklyDays, setWeeklyDays] = useState<number[]>([])
  const [weeklySaving, setWeeklySaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<OfficialHoliday | null>(null)
  useEffect(() => {
    let active = true
    holidayService.getOfficialHolidays(month.getFullYear()).then(result => {
      if (!active) return
      if (result.error) setNotice(result.error.message)
      else setItems(result.data ?? [])
    })
    return () => { active = false }
  }, [month.getFullYear()])
  useEffect(() => {
    let active = true
    weeklyHolidayService.getWeekdays().then(result => {
      if (!active) return
      if (result.error) setNotice(result.error.message)
      else setWeeklyDays(result.data ?? [])
    })
    return () => { active = false }
  }, [])
  const list = items.filter(i => (!query || i.name.toLowerCase().includes(query.toLowerCase())) && new Date(`${i.date}T00:00:00`).getFullYear() === month.getFullYear() && new Date(`${i.date}T00:00:00`).getMonth() === month.getMonth())
  const marks: Record<string, CalendarMark> = {}
  items.forEach(item => { marks[item.date] = item.category === 'weekly' ? 'weekly-holiday' : 'official-holiday' })
  const openNew = () => { setEditingId(null); setDraft(blankHoliday); setDialog(true) }
  const openEdit = (item: OfficialHoliday) => { setEditingId(item.id); setDraft({ name: item.name, date: item.date, category: item.category, announcementSource: item.announcementSource, sourceUrl: item.sourceUrl ?? '', confirmed: item.confirmed, notes: item.notes ?? '' }); setDialog(true) }
  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    const result = editingId ? await holidayService.updateHoliday(editingId, draft) : await holidayService.createHoliday(draft)
    if (result.error) { setNotice(result.error.message); return }
    if (result.data) setItems(list => editingId ? list.map(item => item.id === result.data!.id ? result.data! : item) : [...list, result.data!])
    setDialog(false); setNotice('تم حفظ العطلة.')
  }
  const toggleConfirmed = async (item: OfficialHoliday) => {
    const result = await holidayService.updateHoliday(item.id, { confirmed: !item.confirmed })
    if (result.error) { setNotice(result.error.message); return }
    if (result.data) setItems(list => list.map(h => h.id === item.id ? result.data! : h))
    setNotice(item.confirmed ? 'أُعيدت العطلة إلى حالة غير مؤكدة.' : 'تم تأكيد العطلة وحفظ التغيير.')
  }
  const deleteHoliday = async () => {
    if (!deleteTarget) return
    const result = await holidayService.deleteHoliday(deleteTarget.id)
    if (result.error) { setNotice(result.error.message); setDeleteTarget(null); return }
    setItems(list => list.filter(item => item.id !== deleteTarget.id)); setDeleteTarget(null); setNotice('تم حذف العطلة.')
  }
  const saveWeeklyDays = async () => {
    setWeeklySaving(true)
    const result = await weeklyHolidayService.saveWeekdays(weeklyDays)
    setWeeklySaving(false)
    if (result.error) { setNotice(result.error.message); return }
    setNotice('تم حفظ أيام العطلة الأسبوعية.')
  }
  return <>
    <PageHeading eyebrow="مصر · تواريخ حسب المصادر" title="العطلات الرسمية" description="أدر العطلات المُعلنة والمناسبات، مع مصدر الإعلان وحالة التأكيد." actions={<Button onClick={openNew}><Plus size={16} />إضافة عطلة</Button>} />
    <div className="holiday-policy panel"><ShieldCheck size={18} /><p>لا تتضمن هذه الواجهة تواريخ افتراضية. أضف العطلات بعد ورودها من مصدر رسمي أو من خدمة مستقبلية.</p><span className="policy-tag">بيانات رسمية فقط</span></div>
    {notice && <InlineNotice onClose={() => setNotice('')}>{notice}</InlineNotice>}
    <div className="holiday-layout"><MonthCalendar month={month} onMonthChange={setMonth} marks={marks} /><section className="panel holiday-list"><div className="panel-heading"><div><h2>قائمة الشهر</h2><p>{new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric' }).format(month)}</p></div><span className="count-pill">{list.length}</span></div><div className="search-box holiday-search"><Search size={15} /><input placeholder="ابحث عن عطلة" value={query} onChange={e => setQuery(e.target.value)} /></div>{list.length === 0 ? <EmptyState title="لا توجد عطلات مُضافة" description="لن تظهر تواريخ حتى تدخلها الإدارة أو الخدمة الرسمية." icon="records" /> : <div className="holiday-items">{list.map(item => <article key={item.id} className="holiday-item"><div className="holiday-date"><strong>{new Intl.DateTimeFormat('ar-EG', { day: 'numeric' }).format(new Date(`${item.date}T00:00:00`))}</strong><span>{new Intl.DateTimeFormat('ar-EG', { month: 'short' }).format(new Date(`${item.date}T00:00:00`))}</span></div><div className="holiday-copy"><strong>{item.name}</strong><span>{holidayLabels[item.category]} · {item.announcementSource || 'المصدر غير محدد'}</span><StatusBadge status={item.confirmed ? 'confirmed' : 'unconfirmed'} /></div><div className="holiday-actions"><button className="icon-button" title={item.confirmed ? 'إلغاء التأكيد' : 'تأكيد رسمي'} onClick={() => toggleConfirmed(item)}>{item.confirmed ? <Check size={15} /> : <ShieldCheck size={15} />}</button><button className="icon-button" title="تعديل" onClick={() => openEdit(item)}><Pencil size={15} /></button><button className="icon-button" title="حذف" onClick={() => setDeleteTarget(item)}><Trash2 size={15} /></button></div></article>)}</div>}</section></div>
    <section className="panel holiday-rules"><div className="panel-heading"><div><h2>أيام العطلة الأسبوعية</h2><p>اختر الأيام التي لا تدخل في احتساب الغياب. لا توجد أيام محددة افتراضياً.</p></div><CalendarDays size={17} className="muted-icon" /></div><div className="weekday-selector">{['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'].map((day, weekday) => <label key={day}><input type="checkbox" checked={weeklyDays.includes(weekday)} onChange={event => setWeeklyDays(days => event.target.checked ? [...days, weekday].sort() : days.filter(value => value !== weekday))} /><span>{day}</span></label>)}</div><div className="weekday-actions"><span>{weeklyDays.length ? `تم تحديد ${weeklyDays.length} أيام` : 'لم يتم تحديد أيام راحة أسبوعية'}</span><Button variant="secondary" disabled={weeklySaving} onClick={() => void saveWeeklyDays()}>{weeklySaving ? 'جارٍ الحفظ' : 'حفظ الأيام'}</Button></div></section>
    <section className="panel holiday-rules"><div className="panel-heading"><div><h2>قواعد احتساب الغياب</h2><p>تُطبق هذه الاستثناءات عند احتساب أيام العمل المؤهلة.</p></div><CalendarDays size={17} className="muted-icon" /></div><div className="rule-grid"><div><span className="rule-symbol">١</span><strong>العطلات الرسمية</strong><small>لا تُحتسب كغياب</small></div><div><span className="rule-symbol">٢</span><strong>العطلات الأسبوعية</strong><small>لا تُحتسب كغياب</small></div><div><span className="rule-symbol">٣</span><strong>الإجازة المعتمدة</strong><small>لا تُحتسب كغياب</small></div><div><span className="rule-symbol">٤</span><strong>أيام العمل المؤهلة</strong><small>فقط تدخل في النسبة</small></div></div></section>
    {dialog && <Modal title={editingId ? 'تعديل العطلة' : 'إضافة عطلة'} description="أدخل التفاصيل كما وردت في الإعلان الرسمي أو قرار الإدارة." onClose={() => setDialog(false)}><form className="modal-form" onSubmit={save}><FormField label="اسم العطلة"><input required value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></FormField><FormField label="التاريخ"><input type="date" required value={draft.date} onChange={e => setDraft({ ...draft, date: e.target.value })} /></FormField><FormField label="فئة العطلة"><select value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value as OfficialHoliday['category'] })}>{Object.entries(holidayLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></FormField><FormField label="مصدر الإعلان الرسمي"><input value={draft.announcementSource} onChange={e => setDraft({ ...draft, announcementSource: e.target.value })} placeholder="اسم الجهة المُعلنة" /></FormField><FormField label="رابط المصدر"><input type="url" value={draft.sourceUrl ?? ''} onChange={e => setDraft({ ...draft, sourceUrl: e.target.value })} placeholder="https://…" /></FormField><label className="check-row"><input type="checkbox" checked={draft.confirmed} onChange={e => setDraft({ ...draft, confirmed: e.target.checked })} /><span>تم التأكيد رسمياً</span></label><FormField label="ملاحظات"><textarea rows={3} value={draft.notes} onChange={e => setDraft({ ...draft, notes: e.target.value })} /></FormField><div className="modal-actions"><Button type="button" variant="secondary" onClick={() => setDialog(false)}>إلغاء</Button><Button type="submit">{editingId ? 'حفظ التعديل' : 'إضافة العطلة'}</Button></div></form></Modal>}
    {deleteTarget && <Modal title="حذف العطلة؟" description={deleteTarget.name} onClose={() => setDeleteTarget(null)}><p className="confirmation-copy">سيُحذف هذا السجل بعد التأكيد.</p><div className="modal-actions"><Button variant="secondary" onClick={() => setDeleteTarget(null)}>إلغاء</Button><Button variant="danger" onClick={() => void deleteHoliday()}><Trash2 size={15} />حذف</Button></div></Modal>}
  </>
}

function downloadAttendanceCsv(records: Attendance[], month: string) {
  const headers = ['تاريخ الحضور', 'اسم الموظف', 'الرقم الوظيفي', 'الحالة', 'وقت الحضور', 'وقت الانصراف']
  const rows = records.map(record => [record.date, record.employeeName, record.employeeId, statusChoices.find(item => item.id === record.status)?.label ?? record.status, record.checkIn ?? '', record.checkOut ?? ''])
  const escapeCell = (value: string) => `"${value.replace(/"/g, '""')}"`
  const content = `\uFEFF${[headers, ...rows].map(row => row.map(escapeCell).join(',')).join('\r\n')}`
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url; anchor.download = `attendance-${month}.csv`; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function downloadCsv(headers: string[], rows: string[][], filename: string) {
  const escapeCell = (value: string) => `"${String(value).replace(/"/g, '""')}"`
  const content = `\uFEFF${[headers, ...rows].map(row => row.map(escapeCell).join(',')).join('\r\n')}`
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url; anchor.download = `${filename}.csv`; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function ReportsPage() {
  const [reportType, setReportType] = useState('monthly')
  const [from, setFrom] = useState(() => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit' }).format(new Date())
    return `${today}-01`
  })
  const [to, setTo] = useState(() => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()))
  const [employee, setEmployee] = useState('')
  const [notice, setNotice] = useState('')
  const [reportRows, setReportRows] = useState<Attendance[]>([])
  const [reportVacations, setReportVacations] = useState<Vacation[]>([])
  const [reportStats, setReportStats] = useState<import('../types').AttendanceStatistics | null>(null)
  const [reportLoaded, setReportLoaded] = useState(false)
  const [reportLoading, setReportLoading] = useState(false)
  const [monthlyMonth, setMonthlyMonth] = useState(() => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}` })
  const [monthlyRows, setMonthlyRows] = useState<Attendance[]>([])
  const [monthlyArchive, setMonthlyArchive] = useState<MonthlyReportArchiveItem[]>([])
  const [monthlyLoaded, setMonthlyLoaded] = useState(false)
  const [monthlyLoading, setMonthlyLoading] = useState(false)
  const { session } = useAuthSession()
  const authenticatedRole = session?.role ?? null
  const canDownloadMonthly = canDownloadModeratorReports(authenticatedRole)
  const reportNames: Record<string, string> = { monthly: 'تقرير الحضور الشهري', summaries: 'ملخصات الموظفين', absences: 'تقرير الغياب', vacations: 'تقرير الإجازات', late: 'تقرير التأخيرات' }
  const reportRangeRows = reportType === 'absences' ? reportRows.filter(row => row.status === 'absent')
    : reportType === 'late' ? reportRows.filter(row => row.status === 'late' && row.checkIn && row.checkOut)
      : reportRows
  const filteredVacations = reportVacations.filter(vacation => (!employee || vacation.employeeId === employee)
    && (!from || vacation.endDate >= from) && (!to || vacation.startDate <= to))
  const groupedEmployeeRows = [...reportRangeRows.reduce((groups, row) => {
    const current = groups.get(row.employeeId) ?? { id: row.employeeId, name: row.employeeName, records: 0, completed: 0, absences: 0, late: 0 }
    current.records += 1
    if ((row.status === 'present' || row.status === 'late') && row.checkIn && row.checkOut) current.completed += 1
    if (row.status === 'absent') current.absences += 1
    if (row.status === 'late' && row.checkIn && row.checkOut) current.late += 1
    groups.set(row.employeeId, current)
    return groups
  }, new Map<string, { id: string; name: string; records: number; completed: number; absences: number; late: number }>()).values()]
  const completedAttendanceDays = new Set(reportRows
    .filter(row => (row.status === 'present' || row.status === 'late') && Boolean(row.checkIn?.trim()) && Boolean(row.checkOut?.trim()))
    .map(row => `${row.employeeId}:${row.date}`)).size
  const exportReport = (format: string) => {
    if (!reportLoaded) { setNotice('اعرض نتائج التقرير أولاً قبل التصدير.'); return }
    if (format === 'PDF') { window.print(); return }
    if (reportType === 'vacations') {
      const headers = ['الموظف', 'الرقم الوظيفي', 'نوع الإجازة', 'من', 'إلى', 'الأيام', 'الحالة']
      const rows = filteredVacations.map(item => [item.employeeName, item.employeeId, item.type, item.startDate, item.endDate, String(item.totalDays), item.status])
      downloadCsv(headers, rows, `vacations-${from}-${to}`)
    } else if (reportType === 'summaries') {
      const headers = ['الموظف', 'الرقم الوظيفي', 'السجلات', 'أيام مكتملة', 'الغياب', 'التأخير']
      const rows = groupedEmployeeRows.map(item => [item.name, item.id, String(item.records), String(item.completed), String(item.absences), String(item.late)])
      downloadCsv(headers, rows, `employee-summary-${from}-${to}`)
    } else downloadAttendanceCsv(reportRangeRows, `${from}-${to}`)
  }
  const loadReportResults = async () => {
    if (!canDownloadMonthly) { setNotice('سجّل الدخول بحساب مالك أو مشرف موثّق لعرض تقارير الفريق.'); return }
    if (from && to && to < from) { setNotice('نهاية الفترة يجب أن تكون بعد بدايتها.'); return }
    setReportLoading(true); setReportLoaded(false); setReportRows([]); setReportVacations([]); setReportStats(null); setNotice('')
    const [attendance, vacations, stats] = await Promise.all([
      reportType === 'absences'
        ? attendanceService.getAbsenceReport({ from: from || undefined, to: to || undefined, employeeId: employee || undefined })
        : attendanceService.getAttendance({ from: from || undefined, to: to || undefined, employeeId: employee || undefined }),
      vacationService.getVacations(),
      attendanceService.getAttendanceStatistics({ from: from || undefined, to: to || undefined, employeeId: employee || undefined }),
    ])
    setReportLoading(false)
    if (attendance.error) { setNotice(attendance.error.message); return }
    if (vacations.error) { setNotice(vacations.error.message); return }
    setReportRows(attendance.data ?? [])
    setReportVacations(vacations.data ?? [])
    if (!stats.error && stats.data) setReportStats(stats.data)
    setReportLoaded(true)
    const hasResults = reportType === 'vacations' ? (vacations.data ?? []).length > 0 : (attendance.data ?? []).length > 0
    if (!hasResults) setNotice('لا توجد بيانات مطابقة للفترة والفلاتر المختارة.')
    else if (stats.error?.code === 'WEEKLY_RULES_NOT_CONFIGURED') setNotice('تم تحميل السجلات، لكن نسبة الحضور والغياب المؤهل تحتاج ضبط أيام العطلة الأسبوعية أولاً.')
  }
  useEffect(() => {
    let active = true
    if (canDownloadMonthly) monthlyReportService.listReports().then(result => {
      if (!active) return
      if (result.error) setNotice(result.error.message)
      else setMonthlyArchive(result.data ?? [])
    })
    return () => { active = false }
  }, [canDownloadMonthly])
  const downloadArchivedReport = async (item: MonthlyReportArchiveItem) => {
    const result = await monthlyReportService.downloadReport(item)
    if (result.error || !result.data) { setNotice(result.error?.message ?? 'تعذر تنزيل التقرير.'); return }
    const link = document.createElement('a')
    link.href = result.data; link.download = `${item.year}-${String(item.month).padStart(2, '0')}-attendance`; link.click()
  }
  const loadMonthlyReport = async () => {
    if (!canDownloadMonthly) { setNotice('تسجيل الدخول بحساب مشرف موثّق مطلوب لعرض التقرير الشهري.'); return }
    const [year, month] = monthlyMonth.split('-').map(Number)
    if (!year || !month) return
    setMonthlyLoading(true); setMonthlyLoaded(false); setMonthlyRows([]); setNotice('')
    const result = await monthlyReportService.getReport(year, month)
    setMonthlyLoading(false)
    if (result.error) { setNotice(result.error.message); return }
    const rows = result.data?.attendance ?? []
    setMonthlyRows(rows); setMonthlyLoaded(true)
    const archived = await monthlyReportService.archiveReport(year, month, rows.length)
    if (archived.error) { setNotice(archived.error.message); return }
    const archive = await monthlyReportService.listReports()
    if (!archive.error) setMonthlyArchive(archive.data ?? [])
    if (!result.data?.attendance.length) setNotice('لا توجد سجلات حضور لهذا الشهر.')
  }
  const openArchivedReport = async (item: MonthlyReportArchiveItem) => {
    if (!canDownloadMonthly) { setNotice('تسجيل الدخول بحساب مشرف موثّق مطلوب لعرض التقرير الشهري.'); return }
    setMonthlyMonth(`${item.year}-${String(item.month).padStart(2, '0')}`)
    setMonthlyLoading(true); setMonthlyLoaded(false); setNotice('')
    const result = await monthlyReportService.getReport(item.year, item.month)
    setMonthlyLoading(false)
    if (result.error) { setNotice(result.error.message); return }
    setMonthlyRows(result.data?.attendance ?? []); setMonthlyLoaded(true)
  }
  return <>
    <PageHeading eyebrow="مركز التقارير" title="التقارير والتحليلات" description="أنشئ تقارير الحضور والإجازات حسب الفترة والموظف." actions={<><Button variant="secondary" disabled={!reportLoaded || reportLoading} onClick={() => exportReport('PDF')}><FileText size={16} />تصدير PDF</Button><Button variant="secondary" disabled={!reportLoaded || reportLoading} onClick={() => exportReport('Excel')}><FileSpreadsheet size={16} />تنزيل Excel CSV</Button></>} />
    {notice && <InlineNotice onClose={() => setNotice('')}>{notice}</InlineNotice>}
    <section className="panel monthly-report-panel monthly-printable"><div className="panel-heading"><div><div className="eyebrow">مساحة المشرف · تقرير دوري</div><h2>تقرير الحضور الشهري</h2><p>يُتاح للمشرفين المخولين بعد إغلاق الشهر.</p></div><span className="schedule-badge"><CalendarDays size={14} />إنشاء وتنزيل عند الطلب</span></div><div className="monthly-report-controls"><FormField label="الشهر"><input type="month" value={monthlyMonth} onChange={e => { setMonthlyMonth(e.target.value); setMonthlyLoaded(false); setMonthlyRows([]) }} /></FormField><div className="monthly-recipient"><ShieldCheck size={17} /><div><strong>المستلمون</strong><span>حسابات المالك والمشرفين المصرح بها</span></div></div><div className="monthly-report-actions"><Button variant="secondary" disabled={monthlyLoading || !canDownloadMonthly} onClick={() => void loadMonthlyReport()}>{monthlyLoading ? 'جارٍ التحميل…' : 'تحميل بيانات الشهر'}</Button><Button variant="secondary" disabled={!canDownloadMonthly || !monthlyLoaded || monthlyRows.length === 0} onClick={() => downloadAttendanceCsv(monthlyRows, monthlyMonth)}><FileSpreadsheet size={15} />تنزيل CSV لExcel</Button><Button variant="secondary" disabled={!canDownloadMonthly || !monthlyLoaded || monthlyRows.length === 0} onClick={() => window.print()}><FileText size={15} />حفظ PDF</Button></div></div>{monthlyLoaded && monthlyRows.length > 0 ? <div className="table-panel monthly-report-table"><div className="table-scroll"><table><thead><tr><th>الموظف</th><th>التاريخ</th><th>الحضور</th><th>الانصراف</th><th>الحالة</th></tr></thead><tbody>{monthlyRows.map(row => <tr key={row.id}><td><strong>{row.employeeName}</strong><small className="table-subline">{row.employeeId}</small></td><td>{row.date}</td><td>{row.checkIn ?? '—'}</td><td>{row.checkOut ?? '—'}</td><td><StatusBadge status={row.status} /></td></tr>)}</tbody></table></div></div> : <EmptyState title={monthlyLoaded ? 'لا توجد سجلات لهذا الشهر' : 'حمّل بيانات شهر لعرض التقرير'} description="تستطيع تنزيل بيانات الشهر بصيغة CSV المتوافقة مع Excel أو حفظها PDF بعد تحميل السجلات." icon="records" />}<div className="monthly-automation-note"><CircleAlert size={15} /><span>الخطة المجانية لا تشغّل مهاماً مجدولة في الخلفية؛ ينشئ المالك أو المشرف التقرير من هنا عند الحاجة، ثم ينزله CSV أو يحفظه PDF.</span></div></section>
    <section className="panel report-filter"><div className="panel-heading"><div><h2>إعداد التقرير</h2><p>حدد نطاق البيانات التي تريد عرضها.</p></div><Filter size={17} className="muted-icon" /></div><div className="report-fields"><FormField label="نوع التقرير"><select value={reportType} onChange={e => setReportType(e.target.value)}><option value="monthly">تقرير الحضور الشهري</option><option value="summaries">ملخصات الموظفين</option><option value="absences">تقرير الغياب</option><option value="vacations">تقرير الإجازات</option><option value="late">تقرير التأخيرات</option></select></FormField><FormField label="من تاريخ"><input type="date" value={from} onChange={e => setFrom(e.target.value)} /></FormField><FormField label="إلى تاريخ"><input type="date" value={to} onChange={e => setTo(e.target.value)} /></FormField><FormField label="الرقم الوظيفي (اختياري)"><input value={employee} onChange={e => setEmployee(e.target.value)} placeholder="كل الموظفين" /></FormField><Button disabled={reportLoading || !canDownloadMonthly} onClick={() => void loadReportResults()}>{reportLoading ? 'جارٍ تحميل البيانات…' : <><Search size={15} />عرض النتائج</>}</Button></div></section>
    <div className="report-summary-grid"><MetricCard label="أيام الحضور المكتملة" value={reportLoaded ? String(reportStats?.presentDays ?? completedAttendanceDays) : '—'} detail={reportLoaded ? 'تتطلب تسجيل الحضور والانصراف' : undefined} icon={Check} empty={!reportLoaded} /><MetricCard label="أيام الغياب المؤهلة" value={reportLoaded && reportStats ? String(reportStats.absentDays) : '—'} detail={reportLoaded ? reportStats ? 'بعد استبعاد العطلات والإجازات' : 'اضبط أيام العطلة لحسابها' : undefined} icon={Activity} empty={!reportLoaded || !reportStats} /><MetricCard label="طلبات الإجازة" value={reportLoaded ? String(filteredVacations.length) : '—'} detail={reportLoaded ? 'طلبات ضمن الفترة المحددة' : undefined} icon={CalendarDays} empty={!reportLoaded} /><MetricCard label="نسبة الحضور" value={reportLoaded && reportStats ? `${reportStats.attendancePercentage}%` : '—'} detail={reportLoaded ? reportStats ? 'من أيام العمل المؤهلة' : 'يلزم ضبط قواعد العطلة' : undefined} icon={ArrowUpRight} empty={!reportLoaded || !reportStats} /></div>
    <div className="panel report-result"><div className="panel-heading"><div><h2>{reportNames[reportType]}</h2><p>{from || 'بداية الفترة'} — {to || 'نهاية الفترة'}{employee ? ` · الموظف ${employee}` : ' · جميع الموظفين'}</p></div><button className="icon-button" title="تنزيل التقرير" disabled={!reportLoaded || reportLoading} onClick={() => exportReport('الملف')}><ArrowDownToLine size={17} /></button></div>{!reportLoaded ? <EmptyState title="حدّد الفلاتر واعرض التقرير" description="تُحمّل البيانات الفعلية. لا تُنشأ سجلات تجريبية." icon="records" /> : reportType === 'vacations' ? filteredVacations.length ? <div className="table-scroll"><table><thead><tr><th>الموظف</th><th>الرقم الوظيفي</th><th>نوع الإجازة</th><th>من</th><th>إلى</th><th>الأيام</th><th>الحالة</th></tr></thead><tbody>{filteredVacations.map(item => <tr key={item.id}><td>{item.employeeName}</td><td>{item.employeeId}</td><td>{item.type}</td><td>{item.startDate}</td><td>{item.endDate}</td><td>{item.totalDays}</td><td><StatusBadge status={item.status} /></td></tr>)}</tbody></table></div> : <EmptyState title="لا توجد طلبات إجازة" description="لا توجد طلبات ضمن الفترة والفلاتر المحددة." icon="records" /> : reportType === 'summaries' ? groupedEmployeeRows.length ? <div className="table-scroll"><table><thead><tr><th>الموظف</th><th>الرقم الوظيفي</th><th>السجلات</th><th>أيام مكتملة</th><th>الغياب</th><th>التأخير</th></tr></thead><tbody>{groupedEmployeeRows.map(item => <tr key={item.id}><td>{item.name}</td><td>{item.id}</td><td>{item.records}</td><td>{item.completed}</td><td>{item.absences}</td><td>{item.late}</td></tr>)}</tbody></table></div> : <EmptyState title="لا توجد ملخصات" description="لا توجد سجلات موظفين ضمن الفترة المحددة." icon="records" /> : reportRangeRows.length ? <div className="table-scroll"><table><thead><tr><th>الموظف</th><th>الرقم الوظيفي</th><th>التاريخ</th><th>الحضور</th><th>الانصراف</th><th>الحالة</th></tr></thead><tbody>{reportRangeRows.map(row => <tr key={row.id}><td>{row.employeeName}</td><td>{row.employeeId}</td><td>{row.date}</td><td>{row.checkIn ?? '—'}</td><td>{row.checkOut ?? '—'}</td><td><StatusBadge status={row.status} /></td></tr>)}</tbody></table></div> : <EmptyState title="لا توجد سجلات مطابقة" description="لا توجد سجلات ضمن الفترة والفلاتر المحددة." icon="records" />}</div>
    <div className="report-note"><ShieldCheck size={15} /><span>تعرض هذه الصفحة البيانات الفعلية فقط.</span><span className="report-note-status">{reportLoaded ? 'تم تحميل البيانات' : 'بانتظار اختيار الفترة'}</span></div>
    <section className="panel monthly-archive"><div className="panel-heading"><div><h2>أرشيف التقارير الشهرية</h2><p>تقارير الحضور التي أُتيحت للمشرفين بعد إغلاق كل شهر.</p></div><CalendarRange size={17} className="muted-icon" /></div>{monthlyArchive.length ? <div className="monthly-archive-list">{monthlyArchive.map(item => <div key={item.id}><span className="archive-month">{new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric' }).format(new Date(item.year, item.month - 1, 1))}</span><span className="archive-date">{new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium' }).format(new Date(item.generatedAt))}</span><Button variant="secondary" size="small" onClick={() => void openArchivedReport(item)}>عرض البيانات</Button><Button variant="secondary" size="small" onClick={() => void downloadArchivedReport(item)}><Download size={14} />تنزيل الملف</Button></div>)}</div> : <EmptyState title="لا توجد تقارير شهرية منشورة" description="تظهر بيانات الشهر بعد أن ينشئها المالك أو مشرف مخوّل. نزّل التقرير مجدداً عند الحاجة." icon="records" />}</section>
  </>
}
