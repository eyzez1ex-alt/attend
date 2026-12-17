import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, Check, ClipboardCheck, Plus, ShieldCheck, Timer, Trash2, UserRoundPlus } from 'lucide-react'
import type { Department, Employee, EmployeeRequest, WorkShift } from '../types'
import { Button, EmptyState, FormField, Modal, PageHeading, StatusBadge } from '../components/UI'
import { departmentService, employeeRequestService, employeeService, shiftService } from '../services/api'
import { useAuthSession } from '../hooks/useAuthSession'

const noticeStyle = 'inline-notice'
const shiftNames: Record<WorkShift['name'], string> = { morning: 'صباحية', evening: 'مسائية', night: 'ليلية' }

export function DepartmentsPage() {
  const navigate = useNavigate()
  const { session } = useAuthSession()
  const canAddEmployees = session?.role === 'owner' || session?.role === 'manager'
  const isOwner = session?.role === 'owner'
  const [departments, setDepartments] = useState<Department[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [name, setName] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [assignDepartment, setAssignDepartment] = useState<Department | null>(null)
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('')
  const [deleteDepartmentTarget, setDeleteDepartmentTarget] = useState<Department | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const refresh = async () => {
    const [d, e] = await Promise.all([departmentService.getDepartments(), employeeService.getEmployees()])
    if (d.error || e.error) setNotice(d.error?.message ?? e.error?.message ?? 'تعذر تحميل الأقسام.')
    setDepartments(d.data ?? []); setEmployees(e.data ?? [])
  }
  useEffect(() => { void refresh() }, [])
  const add = async (event: React.FormEvent) => {
    event.preventDefault()
    const result = await departmentService.saveDepartment(name)
    if (result.error) { setNotice(result.error.message); return }
    setDepartments(items => [...items.filter(item => item.id !== result.data!.id), result.data!].sort((a, b) => a.name.localeCompare(b.name)))
    setName(''); setShowCreate(false); setNotice('تم إنشاء القسم.')
  }
  const assignEmployee = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!assignDepartment || !selectedEmployeeId) return
    const employee = employees.find(item => item.id === selectedEmployeeId)
    if (!employee) { setNotice('لم يُعثر على الموظف المختار.'); return }
    setBusy(true)
    const result = await employeeService.updateEmployee(employee.id, { department: assignDepartment.id })
    setBusy(false)
    if (result.error) { setNotice(result.error.message); return }
    if (result.data) setEmployees(current => current.map(item => item.id === result.data!.id ? result.data! : item))
    setNotice(`تم إسناد ${employee.name} إلى قسم ${assignDepartment.name}.`)
    setAssignDepartment(null); setSelectedEmployeeId('')
  }
  const deleteDepartment = async () => {
    if (!deleteDepartmentTarget) return
    setBusy(true)
    const result = await departmentService.deleteDepartment(deleteDepartmentTarget.id)
    setBusy(false)
    if (result.error) { setNotice(result.error.message); setDeleteDepartmentTarget(null); return }
    setDepartments(current => current.filter(item => item.id !== deleteDepartmentTarget.id))
    setEmployees(current => current.map(employee => employee.department === deleteDepartmentTarget.id ? { ...employee, department: '' } : employee))
    setNotice(`تم حذف قسم ${deleteDepartmentTarget.name} وإزالة إسناد موظفيه مع الاحتفاظ بملفاتهم وسجلاتهم.`)
    setDeleteDepartmentTarget(null)
  }
  const countFor = (id: string) => employees.filter(employee => employee.department === id).length
  return <>
    <PageHeading eyebrow="هيكل المؤسسة" title="الأقسام" description="أنشئ أقسام المؤسسة ثم أضف الموظفين من داخل القسم. يستطيع المشرفون والمديرون استعراض جميع الأقسام." actions={isOwner && <Button onClick={() => setShowCreate(true)}><Plus size={16} />إضافة قسم</Button>} />
    {notice && <div className={noticeStyle} role="status">{notice}</div>}
    {!departments.length ? <section className="panel empty-panel"><EmptyState title="لا توجد أقسام بعد" description={isOwner ? 'أضف أول قسم لبدء تنظيم الموظفين.' : 'سيظهر هنا كل قسم يضيفه مالك النظام.'} icon="records" action={isOwner && <Button onClick={() => setShowCreate(true)}><Plus size={16} />إضافة قسم</Button>} /></section> : <div className="department-grid">{departments.map(department => <article className="panel department-card" key={department.id}><div className="department-card-head"><span className="icon-tile"><Building2 size={19} /></span><StatusBadge status={department.active ? 'approved' : 'rejected'}>{department.active ? 'نشط' : 'متوقف'}</StatusBadge></div><h2>{department.name}</h2><p>{countFor(department.id)} موظف</p><div className="department-actions"><Button variant="secondary" onClick={() => navigate(`/admin/employees?department=${encodeURIComponent(department.id)}`)}>عرض الموظفين</Button>{canAddEmployees && <><Button onClick={() => { setAssignDepartment(department); setSelectedEmployeeId('') }}><UserRoundPlus size={15} />إضافة أو نقل موظف</Button><Button variant="secondary" onClick={() => navigate(`/admin/employees?department=${encodeURIComponent(department.id)}&new=1`)}><Plus size={15} />موظف جديد</Button></>}{isOwner && <Button variant="danger" aria-label={`حذف قسم ${department.name}`} onClick={() => setDeleteDepartmentTarget(department)}><Trash2 size={15} />حذف القسم</Button>}</div></article>)}</div>}
    {showCreate && <Modal title="إضافة قسم" description="اختر اسماً واضحاً للقسم. تُنشأ الأقسام بواسطة مالك النظام." onClose={() => setShowCreate(false)}><form className="modal-form" onSubmit={add}><FormField label="اسم القسم"><input required minLength={2} maxLength={80} value={name} onChange={event => setName(event.target.value)} /></FormField><div className="modal-actions"><Button type="button" variant="secondary" onClick={() => setShowCreate(false)}>إلغاء</Button><Button type="submit"><Plus size={15} />إنشاء القسم</Button></div></form></Modal>}
    {assignDepartment && <Modal title={`إضافة أو نقل موظف إلى ${assignDepartment.name}`} description="اختر موظفاً موجوداً. سيُنقل ملفه من قسمه الحالي دون إنشاء سجل موظف مكرر." onClose={() => { if (!busy) { setAssignDepartment(null); setSelectedEmployeeId('') } }}><form className="modal-form" onSubmit={assignEmployee}><FormField label="الموظف"><select required value={selectedEmployeeId} onChange={event => setSelectedEmployeeId(event.target.value)}><option value="">اختر موظفاً</option>{employees.filter(employee => employee.department !== assignDepartment.id).map(employee => { const currentDepartment = departments.find(item => item.id === employee.department)?.name; return <option key={employee.id} value={employee.id}>{employee.name} · {employee.id} · {currentDepartment || 'دون قسم'}</option> })}</select></FormField><div className="form-callout">الموظف يحتفظ برقم هويته الوظيفية وسجلاته، ويتغير القسم المسجل في ملفه فقط.</div><div className="modal-actions"><Button type="button" variant="secondary" disabled={busy} onClick={() => setAssignDepartment(null)}>إلغاء</Button><Button type="submit" disabled={busy || !selectedEmployeeId}><UserRoundPlus size={15} />{busy ? 'جارٍ الحفظ…' : 'إسناد إلى القسم'}</Button></div></form></Modal>}
    {deleteDepartmentTarget && <Modal title="حذف القسم؟" description={deleteDepartmentTarget.name} onClose={() => { if (!busy) setDeleteDepartmentTarget(null) }}><p className="confirmation-copy">سيُحذف القسم، وتُزال عضوية موظفيه من القسم مع إبقاء ملفاتهم وحساباتهم وسجلات الحضور والإجازات كما هي.</p><div className="modal-actions"><Button variant="secondary" disabled={busy} onClick={() => setDeleteDepartmentTarget(null)}>إلغاء</Button><Button variant="danger" disabled={busy} onClick={() => void deleteDepartment()}><Trash2 size={15} />{busy ? 'جارٍ الحذف…' : 'حذف القسم'}</Button></div></Modal>}
  </>
}

export function ReviewRequestsPage() {
  const { session } = useAuthSession()
  const [items, setItems] = useState<EmployeeRequest[]>([])
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState('')
  const canReject = session?.role === 'owner' || session?.role === 'manager'
  const reload = async () => { const result = await employeeRequestService.getRequests(); if (result.error) setNotice(result.error.message); else setItems(result.data ?? []) }
  useEffect(() => { void reload() }, [])
  const review = async (item: EmployeeRequest, outcome: 'APPROVE' | 'REJECT') => {
    setBusy(item.id)
    const result = await employeeRequestService.review(item.id, outcome)
    setBusy('')
    if (result.error) { setNotice(result.error.message); return }
    const status = result.data ?? 'pending'
    setItems(current => current.map(row => row.id === item.id ? { ...row, status, approvals: outcome === 'APPROVE' ? [...row.approvals, session?.userId ?? ''] : row.approvals } : row))
    setNotice(status === 'pending' ? 'سُجلت موافقتك الأولى. ينتظر الطلب موافقة مشرف ثانٍ.' : status === 'approved' ? 'تم اعتماد الطلب وتحديث سجل الحضور.' : 'تم رفض الطلب.')
  }
  const pending = items.filter(item => item.status === 'pending')
  const history = items.filter(item => item.status !== 'pending')
  return <>
    <PageHeading eyebrow="مراجعة الفريق" title="طلبات الموظفين" description="طلبات تسجيل الحضور أو الانصراف المنسي. موافقة المشرفين تتطلب مشرفين مختلفين؛ المدير أو المالك يستطيع اعتماد القرار مباشرة." />
    {notice && <div className={noticeStyle} role="status">{notice}</div>}
    <section className="panel"><div className="panel-heading"><div><h2>بانتظار الموافقة</h2><p>{pending.length} طلب</p></div><ClipboardCheck size={18} /></div>{!pending.length ? <EmptyState title="لا توجد طلبات معلقة" description="ستظهر طلبات الموظفين الجديدة هنا." icon="records" /> : <div className="request-list">{pending.map(item => <article className="request-row" key={item.id}><div><strong>{item.employeeName} · {item.employeeId}</strong><p>{item.kind === 'missed-check-in' ? 'طلب إثبات حضور منسي' : item.kind === 'attendance-correction' ? 'طلب تعديل سجل حضور' : 'طلب إثبات انصراف منسي'} · {item.workDate} · {new Date(item.requestedTime ?? '').toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</p>{item.kind === 'attendance-correction' && <small>التعديل المطلوب: {item.proposedCheckIn ?? '—'} حضور · {item.proposedCheckOut ?? '—'} انصراف · {item.proposedStatus ?? '—'}</small>}{item.notes && <small>{item.notes}</small>}<small>الموافقات: {item.approvals.length} من ٢</small></div><div className="department-actions"><Button variant="secondary" disabled={!canReject || Boolean(busy)} onClick={() => void review(item, 'REJECT')}>رفض</Button><Button disabled={Boolean(busy)} onClick={() => void review(item, 'APPROVE')}><Check size={15} />{busy === item.id ? 'جارٍ الحفظ' : 'موافقة'}</Button></div></article>)}</div>}</section>
    <section className="panel history-panel"><div className="panel-heading"><div><h2>سجل القرارات</h2><p>الطلبات التي اعتمدت أو رُفضت</p></div><ShieldCheck size={18} /></div>{history.length ? <div className="history-strip">{history.map(item => <div key={item.id}><StatusBadge status={item.status} /><strong>{item.employeeName}</strong><span>{item.workDate} · {item.approvals.length} موافقة</span></div>)}</div> : <EmptyState title="لا يوجد سجل قرارات" description="ستظهر الطلبات بعد إغلاقها." icon="records" />}</section>
  </>
}

const emptyShift = (name: WorkShift['name']): WorkShift => ({ id: name, name, startTime: '', checkInOpensAt: '', checkInClosesAt: '', checkOutOpensAt: '', checkOutClosesAt: '', active: false })
export function ShiftSettingsPage() {
  const [shifts, setShifts] = useState<WorkShift[]>((['morning', 'evening', 'night'] as WorkShift['name'][]).map(emptyShift))
  const [notice, setNotice] = useState('')
  useEffect(() => { shiftService.getShifts().then(result => { if (result.error) setNotice(result.error.message); else if (result.data?.length) setShifts(current => current.map(shift => result.data!.find(item => item.id === shift.id) ?? shift)) }) }, [])
  const update = (id: string, field: keyof WorkShift, value: string | boolean) => setShifts(current => current.map(shift => shift.id === id ? { ...shift, [field]: value } : shift))
  const save = async (shift: WorkShift) => { const result = await shiftService.saveShift(shift); setNotice(result.error?.message ?? `تم حفظ الشيفت ${shiftNames[shift.name]}.`) }
  return <>
    <PageHeading eyebrow="جدول الورديات" title="الشيفتات" description="عرّف الشيفتات الصباحية والمسائية والليلية. اترك الشيفت غير موجود عند إيقافه، وحدد نوافذ تسجيل الحضور والانصراف." />
    {notice && <div className={noticeStyle} role="status">{notice}</div>}
    <div className="shift-grid">{shifts.map(shift => <section className="panel shift-card" key={shift.id}><div className="panel-heading"><div><h2>{shiftNames[shift.name]}</h2><p>{shift.active ? 'مفعّل' : 'غير مفعّل'}</p></div><Timer size={18} /></div><label className="switch-row"><span>تفعيل الشيفت</span><input type="checkbox" checked={shift.active} onChange={event => update(shift.id, 'active', event.target.checked)} /></label>{shift.active && <div className="shift-fields"><FormField label="بداية الشيفت"><input type="time" value={shift.startTime} onChange={event => update(shift.id, 'startTime', event.target.value)} /></FormField><FormField label="فتح تسجيل الحضور"><input type="time" value={shift.checkInOpensAt} onChange={event => update(shift.id, 'checkInOpensAt', event.target.value)} /></FormField><FormField label="إغلاق تسجيل الحضور"><input type="time" value={shift.checkInClosesAt} onChange={event => update(shift.id, 'checkInClosesAt', event.target.value)} /></FormField><FormField label="فتح تسجيل الانصراف"><input type="time" value={shift.checkOutOpensAt} onChange={event => update(shift.id, 'checkOutOpensAt', event.target.value)} /></FormField><FormField label="إغلاق تسجيل الانصراف"><input type="time" value={shift.checkOutClosesAt} onChange={event => update(shift.id, 'checkOutClosesAt', event.target.value)} /></FormField></div>}<Button onClick={() => void save(shift)}>حفظ الشيفت</Button></section>)}</div>
  </>
}

export function EmployeeRequestsPage() {
  const [items, setItems] = useState<EmployeeRequest[]>([])
  const [kind, setKind] = useState<'missed-check-in' | 'missed-check-out'>('missed-check-in')
  const [requestedAt, setRequestedAt] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const reload = async () => { const result = await employeeRequestService.getRequests(); if (result.error) setNotice(result.error.message); else setItems(result.data ?? []) }
  useEffect(() => { void reload() }, [])
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!requestedAt) return
    setBusy(true)
    const local = new Date(requestedAt)
    const result = await employeeRequestService.createPunchRequest({ kind, workDate: new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(local), requestedAt: local.toISOString(), notes })
    setBusy(false)
    if (result.error) { setNotice(result.error.message); return }
    setNotice('تم إرسال الطلب للمراجعة. يلزم موافقة مشرفين مختلفين أو اعتماد المدير/المالك.')
    setRequestedAt(''); setNotes(''); await reload()
  }
  return <>
    <PageHeading eyebrow="طلب تصحيح سجل" title="طلب حضور أو انصراف منسي" description="إذا نسيت تسجيل إحدى البصمتين، أرسل طلباً بالتاريخ والوقت الصحيحين مع سبب مختصر." />
    {notice && <div className="inline-notice" role="status">{notice}</div>}
    <section className="panel request-form-panel"><div className="panel-heading"><div><h2>إرسال طلب</h2><p>لن يتغير سجل الحضور قبل اكتمال الموافقات المطلوبة.</p></div><ClipboardCheck size={18} /></div><form className="modal-form" onSubmit={submit}><FormField label="نوع الطلب"><select value={kind} onChange={event => setKind(event.target.value as Exclude<EmployeeRequest['kind'], 'vacation' | 'attendance-correction'>)}><option value="missed-check-in">نسيت تسجيل الحضور</option><option value="missed-check-out">نسيت تسجيل الانصراف</option></select></FormField><FormField label="تاريخ ووقت البصمة"><input required type="datetime-local" value={requestedAt} onChange={event => setRequestedAt(event.target.value)} /></FormField><FormField label="سبب الطلب"><textarea required maxLength={1000} rows={3} value={notes} onChange={event => setNotes(event.target.value)} placeholder="اشرح سبب نسيان التسجيل" /></FormField><Button type="submit" disabled={busy}>{busy ? 'جارٍ الإرسال…' : 'إرسال للمراجعة'}</Button></form></section>
    <section className="panel history-panel"><div className="panel-heading"><div><h2>طلباتي السابقة</h2><p>حالة الموافقات لكل طلب</p></div><ShieldCheck size={18} /></div>{items.length ? <div className="request-list">{items.map(item => <article className="request-row" key={item.id}><div><strong>{item.kind === 'missed-check-in' ? 'حضور منسي' : 'انصراف منسي'}</strong><p>{item.workDate} · {new Date(item.requestedTime ?? '').toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</p><small>موافقات المشرفين: {item.approvals.length} من ٢</small></div><StatusBadge status={item.status} /></article>)}</div> : <EmptyState title="لا توجد طلبات" description="ستظهر طلبات الحضور أو الانصراف التي ترسلها هنا." icon="records" />}</section>
  </>
}
