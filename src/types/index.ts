export type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave' | 'official-holiday' | 'weekly-holiday'
export type ApprovalStatus = 'pending' | 'approved' | 'rejected'
export type SystemRole = 'owner' | 'manager' | 'moderator' | 'employee'

export interface Employee {
  id: string
  /** Firebase Authentication UID; kept distinct from the employee-facing code. */
  accountUid?: string
  name: string
  email: string
  department: string
  weeklyOffDays?: number[]
  monthlyOffDates?: string[]
  shiftId?: string
  extraWorkDates?: string[]
  active: boolean
  device: 'assigned' | 'unassigned' | 'unknown'
}

export interface Admin { id: string; name: string; email: string }
export interface AuthSession { userId: string; email: string; role: SystemRole }
export interface ModeratorAccess {
  id: string
  email: string
  status: 'pending' | 'active' | 'revoked'
  grantedAt?: string
}
export interface Department { id: string; name: string; active: boolean }
export interface WorkShift { id: string; name: 'morning' | 'evening' | 'night'; startTime: string; checkInOpensAt: string; checkInClosesAt: string; checkOutOpensAt: string; checkOutClosesAt: string; active: boolean }
export interface EmployeeRequest {
  id: string
  employeeId: string
  employeeName: string
  kind: 'vacation' | 'missed-check-in' | 'missed-check-out' | 'attendance-correction'
  status: ApprovalStatus
  workDate?: string
  startDate?: string
  endDate?: string
  type?: string
  requestedTime?: string
  notes: string
  approvals: string[]
  proposedCheckIn?: string
  proposedCheckOut?: string
  proposedStatus?: AttendanceStatus
}
export interface MonthlyAttendanceReport {
  year: number
  month: number
  generatedAt: string
  attendance: Attendance[]
}
export interface MonthlyReportSchedule {
  enabled: boolean
  cadence: 'monthly'
  generationWindow: 'after-month-close'
  recipientRole: 'moderator'
  formats: Array<'pdf' | 'csv'>
}
export interface MonthlyReportArchiveItem {
  id: string
  year: number
  month: number
  generatedAt: string
  formats: Array<'pdf' | 'csv'>
  storagePath?: string
}
export interface Device { status: 'assigned' | 'unassigned'; label?: string; platform?: string; lastSeenAt?: string }
export interface Attendance {
  id: string
  employeeId: string
  employeeName: string
  date: string
  checkIn?: string
  checkOut?: string
  status: AttendanceStatus
  gpsVerified: boolean | null
  /** Location selected at check-in; check-out must use this same site. */
  locationId?: string
  overtime?: boolean
  arrivalClassification?: 'early' | 'on-time' | 'late'
}
export interface AttendanceActionResult {
  geofenceStatus: 'inside' | 'outside'
  /** Present only after the server accepts and records the requested action. */
  attendance: Attendance | null
}
export interface GeofenceVerification { geofenceStatus: 'inside' | 'outside' }
export interface Vacation {
  id: string
  employeeId: string
  employeeName: string
  type: string
  startDate: string
  endDate: string
  totalDays: number
  status: ApprovalStatus
  approvals?: string[]
  notes?: string
}
export interface OfficialHoliday {
  id: string
  name: string
  date: string
  category: 'national' | 'religious' | 'government' | 'postponed' | 'special' | 'weekly'
  announcementSource: string
  sourceUrl?: string
  confirmed: boolean
  notes?: string
}
export interface WorkLocation {
  id?: string
  name: string
  latitude: number
  longitude: number
  radiusMeters: number
  geofenceStatus: 'configured' | 'not-configured'
}
export interface AttendanceStatistics {
  /** Present/late days count only when both checkIn and checkOut are present. */
  presentDays: number
  absentDays: number
  approvedVacationDays: number
  lateArrivals: number
  attendancePercentage: number
}
export interface AuditEntry {
  id: string
  recordLabel: string
  changedAt: string
  summary: string
}
