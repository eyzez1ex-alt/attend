import { useCallback, useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { LocateFixed, MapPin, Plus, Save, Trash2 } from 'lucide-react'
import type { WorkLocation } from '../types'
import { Button, EmptyState, FormField, PageHeading, StatusBadge } from '../components/UI'
import { locationService } from '../services/api'

const blankLocation: WorkLocation = { name: '', latitude: 0, longitude: 0, radiusMeters: 0, geofenceStatus: 'not-configured' }
export default function LocationManagementPage() {
  const [locations, setLocations] = useState<WorkLocation[]>([])
  const [draft, setDraft] = useState<WorkLocation>(blankLocation)
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [locating, setLocating] = useState(false)
  const mapElement = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const clickCallback = useRef<(lat: number, lng: number) => void>(() => undefined)
  const updateCoords = useCallback((latitude: number, longitude: number) => setDraft(current => ({ ...current, latitude, longitude })), [])
  clickCallback.current = updateCoords

  const reload = async () => {
    setLoading(true)
    const result = await locationService.getWorkLocations()
    if (result.error) setNotice(result.error.message)
    setLocations(result.data ?? [])
    setLoading(false)
  }
  useEffect(() => { void reload() }, [])
  useEffect(() => {
    if (!mapElement.current || map.current) return
    const instance = L.map(mapElement.current, { zoomControl: true }).setView([26.8, 30.8], 5)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(instance)
    instance.on('click', event => clickCallback.current(event.latlng.lat, event.latlng.lng))
    map.current = instance
    layer.current = L.layerGroup().addTo(instance)
    return () => { instance.remove(); map.current = null; layer.current = null }
  }, [])
  useEffect(() => {
    if (!layer.current) return
    layer.current.clearLayers()
    for (const location of locations) {
      L.circle([location.latitude, location.longitude], { radius: location.radiusMeters, color: '#111', fillColor: '#777', fillOpacity: 0.12, weight: 2 }).addTo(layer.current)
      L.circleMarker([location.latitude, location.longitude], { radius: 6, color: '#111', fillColor: '#fff', fillOpacity: 1 }).bindTooltip(location.name).addTo(layer.current)
    }
    if (draft.latitude !== 0 || draft.longitude !== 0) {
      L.circle([draft.latitude, draft.longitude], { radius: draft.radiusMeters, color: '#111', dashArray: '6 6', fillOpacity: 0.05, weight: 2 }).addTo(layer.current)
      L.marker([draft.latitude, draft.longitude]).addTo(layer.current)
    }
  }, [locations, draft.latitude, draft.longitude, draft.radiusMeters, draft.name])
  const select = (location: WorkLocation) => { setDraft({ ...location }); map.current?.setView([location.latitude, location.longitude], Math.max(map.current.getZoom(), 14)) }
  const useCurrentLocation = () => {
    if (!navigator.geolocation) { setNotice('تحديد الموقع غير متاح في هذا المتصفح. افتح التطبيق عبر اتصال آمن HTTPS أو أدخل الإحداثيات يدوياً.'); return }
    setLocating(true)
    setNotice('جارٍ تحديد موقع الجهاز… اسمح بالوصول للموقع إذا ظهرت رسالة المتصفح.')
    navigator.geolocation.getCurrentPosition(position => {
      const { latitude, longitude } = position.coords
      setDraft(current => ({ ...current, latitude, longitude }))
      map.current?.setView([latitude, longitude], 17, { animate: true })
      setNotice('تم تحديد موقع الجهاز. راجع النقطة على الخريطة وأدخل اسم الموقع ونصف القطر ثم احفظه.')
      setLocating(false)
    }, error => {
      const message = error.code === error.PERMISSION_DENIED
        ? 'لم يُسمح للتطبيق باستخدام الموقع. فعّل إذن الموقع من إعدادات المتصفح ثم أعد المحاولة.'
        : error.code === error.POSITION_UNAVAILABLE
          ? 'تعذر على الجهاز تحديد موقعه الآن. جرّب تشغيل خدمات الموقع أو أدخل الإحداثيات يدوياً.'
          : 'استغرق تحديد الموقع وقتاً طويلاً. أعد المحاولة بالقرب من نافذة أو خارج المبنى.'
      setNotice(message)
      setLocating(false)
    }, { enableHighAccuracy: true, maximumAge: 30_000, timeout: 20_000 })
  }
  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!draft.name.trim() || (draft.latitude === 0 && draft.longitude === 0)) { setNotice('أدخل اسم الموقع واختر مركز النطاق على الخريطة.'); return }
    const result = await locationService.updateWorkLocation(draft)
    if (result.error) { setNotice(result.error.message); return }
    setLocations(current => draft.id ? current.map(item => item.id === draft.id ? result.data! : item) : [...current, result.data!])
    setDraft({ ...blankLocation, id: undefined }); setNotice('تم حفظ موقع الحضور ونطاقه.')
    await reload()
  }
  const remove = async (location: WorkLocation) => {
    if (!location.id || !window.confirm(`حذف موقع «${location.name}»؟`)) return
    const result = await locationService.deleteWorkLocation(location.id)
    if (result.error) { setNotice(result.error.message); return }
    setLocations(current => current.filter(item => item.id !== location.id)); setDraft({ ...blankLocation }); setNotice('تم حذف الموقع.')
  }
  const area = Math.PI * draft.radiusMeters * draft.radiusMeters
  return <>
    <PageHeading eyebrow="إعدادات الحضور" title="مواقع ونطاقات الحضور" description="المالك والمدير فقط يضيفان أو يعدّلان المواقع. اختر مركز كل نطاق على الخريطة وحدد نصف قطره بالمتر." actions={<Button onClick={() => setDraft({ ...blankLocation })}><Plus size={16} />موقع جديد</Button>} />
    {notice && <div className="inline-notice" role="status">{notice}</div>}
    <div className="locations-layout">
      <section className="panel location-editor"><div className="panel-heading"><div><h2>بيانات الموقع</h2><p>مركز مستقل ونطاق دائري لكل موقع</p></div><MapPin size={18} /></div>
        <form className="modal-form" onSubmit={save}>
          <FormField label="اسم الموقع"><input required maxLength={120} value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} placeholder="مثال: المقر الرئيسي" /></FormField>
          <div className="form-grid-two"><FormField label="خط العرض"><input type="number" step="any" required value={draft.latitude || ''} onChange={event => setDraft({ ...draft, latitude: Number(event.target.value) })} /></FormField><FormField label="خط الطول"><input type="number" step="any" required value={draft.longitude || ''} onChange={event => setDraft({ ...draft, longitude: Number(event.target.value) })} /></FormField></div>
          <FormField label="نصف القطر بالمتر"><input type="number" min={10} max={10000} step={1} required value={draft.radiusMeters || ''} onChange={event => setDraft({ ...draft, radiusMeters: Number(event.target.value) })} /><small className="field-hint">حدده لكل موقع بين ١٠ و١٠٬٠٠٠ متر؛ المساحة التقريبية {draft.radiusMeters ? `${Math.round(area).toLocaleString('ar-EG')} م²` : 'ستظهر بعد تحديد النطاق'}.</small></FormField>
          <div className="form-callout">انقر على الخريطة لتحديد المركز. دائرة كل موقع تُعرض على الخريطة بحدود نصف قطرها المحدد.</div>
          <div className="modal-actions"><Button type="button" variant="secondary" onClick={() => setDraft({ ...blankLocation })}>إلغاء التحديد</Button><Button type="submit"><Save size={15} />حفظ الموقع</Button></div>
        </form>
        <div className="location-list"><h3>المواقع المحفوظة</h3>{loading ? <p>جارٍ تحميل المواقع…</p> : locations.length === 0 ? <p>لا توجد مواقع مضافة بعد.</p> : locations.map(location => <div className="location-list-row" key={location.id}><button onClick={() => select(location)}><strong>{location.name}</strong><span>{location.radiusMeters} م · {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}</span></button><StatusBadge status="approved">نشط</StatusBadge><button className="icon-button" title="حذف الموقع" onClick={() => void remove(location)}><Trash2 size={15} /></button></div>)}</div>
      </section>
      <section className="panel location-map-panel"><div className="panel-heading"><div><h2>تحديد مركز النطاق</h2><p>انقر لاختيار موقع العمل أو استخدم موقع الجهاز الحالي</p></div><Button type="button" variant="secondary" disabled={locating} onClick={useCurrentLocation}><LocateFixed size={16} />{locating ? 'جارٍ تحديد الموقع…' : 'استخدم موقعي الحالي'}</Button></div><div className="work-location-map" ref={mapElement} aria-label="خريطة تحديد موقع العمل" />{locations.length === 0 && <EmptyState title="لم تُضف مواقع بعد" description="حدد نقطة على الخريطة ثم احفظ أول نطاق." icon="records" />}</section>
    </div>
  </>
}
