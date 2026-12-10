import { ConnectorConfig, DataConnect, OperationOptions, ExecuteOperationResponse } from 'firebase-admin/data-connect';

export const connectorConfig: ConnectorConfig;

export type TimestampString = string;
export type UUIDString = string;
export type Int64String = string;
export type DateString = string;


export interface AdminLog_Key {
  id: UUIDString;
  __typename?: 'AdminLog_Key';
}

export interface ApproveVacationData {
  vacation?: unknown | null;
  _execute?: number | null;
}

export interface ApproveVacationVariables {
  id: UUIDString;
  decisionNote?: string | null;
}

export interface Attendance_Key {
  id: UUIDString;
  __typename?: 'Attendance_Key';
}

export interface CreateAdminVacationRequestData {
  vacation?: unknown | null;
  _execute?: number | null;
}

export interface CreateAdminVacationRequestVariables {
  employeeCode: string;
  vacationType: string;
  startDate: DateString;
  endDate: DateString;
  requestNote?: string | null;
}

export interface CreateEmployeeData {
  employee?: unknown | null;
  _execute?: number | null;
}

export interface CreateEmployeeVariables {
  employeeCode: string;
  firebaseUid?: string | null;
  fullName: string;
  email: string;
  department?: string | null;
  isActive: boolean;
  deviceStatus: string;
}

export interface CreateOfficialHolidayData {
  officialHoliday?: unknown | null;
  _execute?: number | null;
}

export interface CreateOfficialHolidayVariables {
  holidayName: string;
  holidayDate: DateString;
  category: string;
  announcementSource?: string | null;
  sourceUrl?: string | null;
  confirmationStatus: string;
  notes?: string | null;
}

export interface CreateVacationRequestData {
  vacation?: unknown | null;
}

export interface CreateVacationRequestVariables {
  vacationType: string;
  startDate: DateString;
  endDate: DateString;
  requestNote?: string | null;
}

export interface DeleteEmployeeData {
  deleted?: number | null;
}

export interface DeleteEmployeeVariables {
  employeeCode: string;
}

export interface DeleteOfficialHolidayData {
  deleted?: number | null;
}

export interface DeleteOfficialHolidayVariables {
  id: UUIDString;
}

export interface DeleteVacationData {
  deleted?: number | null;
}

export interface DeleteVacationVariables {
  id: UUIDString;
}

export interface Device_Key {
  id: UUIDString;
  __typename?: 'Device_Key';
}

export interface Employee_Key {
  id: UUIDString;
  __typename?: 'Employee_Key';
}

export interface GetActiveWorkLocationData {
  workLocations?: unknown[] | null;
}

export interface GetMonthlyReportRowsData {
  rows?: unknown[] | null;
}

export interface GetMonthlyReportRowsVariables {
  fromDate: DateString;
  toDate: DateString;
}

export interface GetMyAttendanceData {
  attendances?: unknown[] | null;
}

export interface GetMyDeviceData {
  devices?: unknown[] | null;
}

export interface GetMyEmployeeProfileData {
  employees?: unknown[] | null;
}

export interface GetMyVacationsData {
  vacations?: unknown[] | null;
}

export interface GetOfficialHolidayByIdData {
  officialHolidays?: unknown[] | null;
}

export interface GetOfficialHolidayByIdVariables {
  id: UUIDString;
}

export interface ListAdminLogsData {
  adminLogs?: unknown[] | null;
}

export interface ListAttendanceByRangeData {
  attendances?: unknown[] | null;
}

export interface ListAttendanceByRangeVariables {
  fromDate: DateString;
  toDate: DateString;
}

export interface ListAttendanceForEmployeeByRangeData {
  attendances?: unknown[] | null;
}

export interface ListAttendanceForEmployeeByRangeVariables {
  employeeCode: string;
  fromDate: DateString;
  toDate: DateString;
}

export interface ListEmployeesData {
  employees?: unknown[] | null;
}

export interface ListModeratorAccessData {
  moderatorAccesses?: unknown[] | null;
}

export interface ListMonthlyReportsData {
  monthlyReports?: unknown[] | null;
}

export interface ListOfficialHolidaysForRangeData {
  officialHolidays?: unknown[] | null;
}

export interface ListOfficialHolidaysForRangeVariables {
  fromDate: DateString;
  toDate: DateString;
}

export interface ListVacationRequestsData {
  vacations?: unknown[] | null;
}

export interface ListWeeklyHolidayRulesData {
  weeklyHolidayRules?: unknown[] | null;
}

export interface ModeratorAccess_Key {
  firebaseUid: string;
  __typename?: 'ModeratorAccess_Key';
}

export interface MonthlyReport_Key {
  reportYear: number;
  reportMonth: number;
  __typename?: 'MonthlyReport_Key';
}

export interface OfficialHoliday_Key {
  id: UUIDString;
  __typename?: 'OfficialHoliday_Key';
}

export interface RegisterCheckInData {
  attendance?: unknown | null;
}

export interface RegisterCheckInVariables {
  latitude: number;
  longitude: number;
}

export interface RegisterCheckOutData {
  attendance?: unknown | null;
}

export interface RegisterCheckOutVariables {
  latitude: number;
  longitude: number;
}

export interface RegisterMyDeviceData {
  device?: unknown | null;
  _execute?: number | null;
}

export interface RegisterMyDeviceVariables {
  deviceKey: string;
  label: string;
  platform: string;
}

export interface RejectVacationData {
  vacation?: unknown | null;
  _execute?: number | null;
}

export interface RejectVacationVariables {
  id: UUIDString;
  decisionNote?: string | null;
}

export interface ResetEmployeeDeviceData {
  resetDevice?: number | null;
  employee?: unknown | null;
  audit?: number | null;
}

export interface ResetEmployeeDeviceVariables {
  employeeCode: string;
}

export interface SaveModeratorAccessData {
  moderator?: unknown | null;
  _execute?: number | null;
}

export interface SaveModeratorAccessVariables {
  firebaseUid: string;
  email: string;
  enabled: boolean;
}

export interface SaveMonthlyReportArchiveData {
  report?: unknown | null;
}

export interface SaveMonthlyReportArchiveVariables {
  reportYear: number;
  reportMonth: number;
  storagePath: string;
  recordCount: number;
}

export interface SaveWeeklyHolidayRulesData {
  rulesSaved?: number | null;
  _execute?: number | null;
}

export interface SaveWeeklyHolidayRulesVariables {
  weekdays: number[];
}

export interface SaveWorkLocationData {
  workLocation?: unknown | null;
  _execute?: number | null;
}

export interface SaveWorkLocationVariables {
  locationName: string;
  latitude: number;
  longitude: number;
}

export interface UpdateAttendanceData {
  attendance?: unknown | null;
}

export interface UpdateAttendanceVariables {
  employeeCode: string;
  workDate: DateString;
  checkInAt?: TimestampString | null;
  checkOutAt?: TimestampString | null;
  status: string;
  locationCheckStatus: string;
}

export interface UpdateEmployeeData {
  employee?: unknown | null;
  _execute?: number | null;
}

export interface UpdateEmployeeVariables {
  existingCode: string;
  employeeCode: string;
  firebaseUid?: string | null;
  fullName: string;
  email: string;
  department?: string | null;
  isActive: boolean;
  deviceStatus: string;
}

export interface UpdateOfficialHolidayData {
  officialHoliday?: unknown | null;
  _execute?: number | null;
}

export interface UpdateOfficialHolidayVariables {
  id: UUIDString;
  holidayName: string;
  holidayDate: DateString;
  category: string;
  announcementSource?: string | null;
  sourceUrl?: string | null;
  confirmationStatus: string;
  notes?: string | null;
}

export interface UpdateVacationRequestData {
  vacation?: unknown | null;
  _execute?: number | null;
}

export interface UpdateVacationRequestVariables {
  id: UUIDString;
  vacationType: string;
  startDate: DateString;
  endDate: DateString;
  requestNote?: string | null;
}

export interface Vacation_Key {
  id: UUIDString;
  __typename?: 'Vacation_Key';
}

export interface WeeklyHolidayRule_Key {
  weekday: number;
  __typename?: 'WeeklyHolidayRule_Key';
}

export interface WorkLocation_Key {
  locationKey: string;
  __typename?: 'WorkLocation_Key';
}

/** Generated Node Admin SDK operation action function for the 'CreateEmployee' Mutation. Allow users to execute without passing in DataConnect. */
export function createEmployee(dc: DataConnect, vars: CreateEmployeeVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateEmployeeData>>;
/** Generated Node Admin SDK operation action function for the 'CreateEmployee' Mutation. Allow users to pass in custom DataConnect instances. */
export function createEmployee(vars: CreateEmployeeVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateEmployeeData>>;

/** Generated Node Admin SDK operation action function for the 'UpdateEmployee' Mutation. Allow users to execute without passing in DataConnect. */
export function updateEmployee(dc: DataConnect, vars: UpdateEmployeeVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateEmployeeData>>;
/** Generated Node Admin SDK operation action function for the 'UpdateEmployee' Mutation. Allow users to pass in custom DataConnect instances. */
export function updateEmployee(vars: UpdateEmployeeVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateEmployeeData>>;

/** Generated Node Admin SDK operation action function for the 'DeleteEmployee' Mutation. Allow users to execute without passing in DataConnect. */
export function deleteEmployee(dc: DataConnect, vars: DeleteEmployeeVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteEmployeeData>>;
/** Generated Node Admin SDK operation action function for the 'DeleteEmployee' Mutation. Allow users to pass in custom DataConnect instances. */
export function deleteEmployee(vars: DeleteEmployeeVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteEmployeeData>>;

/** Generated Node Admin SDK operation action function for the 'ResetEmployeeDevice' Mutation. Allow users to execute without passing in DataConnect. */
export function resetEmployeeDevice(dc: DataConnect, vars: ResetEmployeeDeviceVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<ResetEmployeeDeviceData>>;
/** Generated Node Admin SDK operation action function for the 'ResetEmployeeDevice' Mutation. Allow users to pass in custom DataConnect instances. */
export function resetEmployeeDevice(vars: ResetEmployeeDeviceVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<ResetEmployeeDeviceData>>;

/** Generated Node Admin SDK operation action function for the 'RegisterMyDevice' Mutation. Allow users to execute without passing in DataConnect. */
export function registerMyDevice(dc: DataConnect, vars: RegisterMyDeviceVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<RegisterMyDeviceData>>;
/** Generated Node Admin SDK operation action function for the 'RegisterMyDevice' Mutation. Allow users to pass in custom DataConnect instances. */
export function registerMyDevice(vars: RegisterMyDeviceVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<RegisterMyDeviceData>>;

/** Generated Node Admin SDK operation action function for the 'UpdateAttendance' Mutation. Allow users to execute without passing in DataConnect. */
export function updateAttendance(dc: DataConnect, vars: UpdateAttendanceVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateAttendanceData>>;
/** Generated Node Admin SDK operation action function for the 'UpdateAttendance' Mutation. Allow users to pass in custom DataConnect instances. */
export function updateAttendance(vars: UpdateAttendanceVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateAttendanceData>>;

/** Generated Node Admin SDK operation action function for the 'CreateVacationRequest' Mutation. Allow users to execute without passing in DataConnect. */
export function createVacationRequest(dc: DataConnect, vars: CreateVacationRequestVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateVacationRequestData>>;
/** Generated Node Admin SDK operation action function for the 'CreateVacationRequest' Mutation. Allow users to pass in custom DataConnect instances. */
export function createVacationRequest(vars: CreateVacationRequestVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateVacationRequestData>>;

/** Generated Node Admin SDK operation action function for the 'CreateAdminVacationRequest' Mutation. Allow users to execute without passing in DataConnect. */
export function createAdminVacationRequest(dc: DataConnect, vars: CreateAdminVacationRequestVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateAdminVacationRequestData>>;
/** Generated Node Admin SDK operation action function for the 'CreateAdminVacationRequest' Mutation. Allow users to pass in custom DataConnect instances. */
export function createAdminVacationRequest(vars: CreateAdminVacationRequestVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateAdminVacationRequestData>>;

/** Generated Node Admin SDK operation action function for the 'DeleteVacation' Mutation. Allow users to execute without passing in DataConnect. */
export function deleteVacation(dc: DataConnect, vars: DeleteVacationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteVacationData>>;
/** Generated Node Admin SDK operation action function for the 'DeleteVacation' Mutation. Allow users to pass in custom DataConnect instances. */
export function deleteVacation(vars: DeleteVacationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteVacationData>>;

/** Generated Node Admin SDK operation action function for the 'UpdateVacationRequest' Mutation. Allow users to execute without passing in DataConnect. */
export function updateVacationRequest(dc: DataConnect, vars: UpdateVacationRequestVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateVacationRequestData>>;
/** Generated Node Admin SDK operation action function for the 'UpdateVacationRequest' Mutation. Allow users to pass in custom DataConnect instances. */
export function updateVacationRequest(vars: UpdateVacationRequestVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateVacationRequestData>>;

/** Generated Node Admin SDK operation action function for the 'ApproveVacation' Mutation. Allow users to execute without passing in DataConnect. */
export function approveVacation(dc: DataConnect, vars: ApproveVacationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<ApproveVacationData>>;
/** Generated Node Admin SDK operation action function for the 'ApproveVacation' Mutation. Allow users to pass in custom DataConnect instances. */
export function approveVacation(vars: ApproveVacationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<ApproveVacationData>>;

/** Generated Node Admin SDK operation action function for the 'RejectVacation' Mutation. Allow users to execute without passing in DataConnect. */
export function rejectVacation(dc: DataConnect, vars: RejectVacationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<RejectVacationData>>;
/** Generated Node Admin SDK operation action function for the 'RejectVacation' Mutation. Allow users to pass in custom DataConnect instances. */
export function rejectVacation(vars: RejectVacationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<RejectVacationData>>;

/** Generated Node Admin SDK operation action function for the 'CreateOfficialHoliday' Mutation. Allow users to execute without passing in DataConnect. */
export function createOfficialHoliday(dc: DataConnect, vars: CreateOfficialHolidayVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateOfficialHolidayData>>;
/** Generated Node Admin SDK operation action function for the 'CreateOfficialHoliday' Mutation. Allow users to pass in custom DataConnect instances. */
export function createOfficialHoliday(vars: CreateOfficialHolidayVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<CreateOfficialHolidayData>>;

/** Generated Node Admin SDK operation action function for the 'UpdateOfficialHoliday' Mutation. Allow users to execute without passing in DataConnect. */
export function updateOfficialHoliday(dc: DataConnect, vars: UpdateOfficialHolidayVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateOfficialHolidayData>>;
/** Generated Node Admin SDK operation action function for the 'UpdateOfficialHoliday' Mutation. Allow users to pass in custom DataConnect instances. */
export function updateOfficialHoliday(vars: UpdateOfficialHolidayVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<UpdateOfficialHolidayData>>;

/** Generated Node Admin SDK operation action function for the 'DeleteOfficialHoliday' Mutation. Allow users to execute without passing in DataConnect. */
export function deleteOfficialHoliday(dc: DataConnect, vars: DeleteOfficialHolidayVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteOfficialHolidayData>>;
/** Generated Node Admin SDK operation action function for the 'DeleteOfficialHoliday' Mutation. Allow users to pass in custom DataConnect instances. */
export function deleteOfficialHoliday(vars: DeleteOfficialHolidayVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<DeleteOfficialHolidayData>>;

/** Generated Node Admin SDK operation action function for the 'SaveWeeklyHolidayRules' Mutation. Allow users to execute without passing in DataConnect. */
export function saveWeeklyHolidayRules(dc: DataConnect, vars: SaveWeeklyHolidayRulesVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<SaveWeeklyHolidayRulesData>>;
/** Generated Node Admin SDK operation action function for the 'SaveWeeklyHolidayRules' Mutation. Allow users to pass in custom DataConnect instances. */
export function saveWeeklyHolidayRules(vars: SaveWeeklyHolidayRulesVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<SaveWeeklyHolidayRulesData>>;

/** Generated Node Admin SDK operation action function for the 'SaveWorkLocation' Mutation. Allow users to execute without passing in DataConnect. */
export function saveWorkLocation(dc: DataConnect, vars: SaveWorkLocationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<SaveWorkLocationData>>;
/** Generated Node Admin SDK operation action function for the 'SaveWorkLocation' Mutation. Allow users to pass in custom DataConnect instances. */
export function saveWorkLocation(vars: SaveWorkLocationVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<SaveWorkLocationData>>;

/** Generated Node Admin SDK operation action function for the 'SaveModeratorAccess' Mutation. Allow users to execute without passing in DataConnect. */
export function saveModeratorAccess(dc: DataConnect, vars: SaveModeratorAccessVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<SaveModeratorAccessData>>;
/** Generated Node Admin SDK operation action function for the 'SaveModeratorAccess' Mutation. Allow users to pass in custom DataConnect instances. */
export function saveModeratorAccess(vars: SaveModeratorAccessVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<SaveModeratorAccessData>>;

/** Generated Node Admin SDK operation action function for the 'RegisterCheckIn' Mutation. Allow users to execute without passing in DataConnect. */
export function registerCheckIn(dc: DataConnect, vars: RegisterCheckInVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<RegisterCheckInData>>;
/** Generated Node Admin SDK operation action function for the 'RegisterCheckIn' Mutation. Allow users to pass in custom DataConnect instances. */
export function registerCheckIn(vars: RegisterCheckInVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<RegisterCheckInData>>;

/** Generated Node Admin SDK operation action function for the 'RegisterCheckOut' Mutation. Allow users to execute without passing in DataConnect. */
export function registerCheckOut(dc: DataConnect, vars: RegisterCheckOutVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<RegisterCheckOutData>>;
/** Generated Node Admin SDK operation action function for the 'RegisterCheckOut' Mutation. Allow users to pass in custom DataConnect instances. */
export function registerCheckOut(vars: RegisterCheckOutVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<RegisterCheckOutData>>;

/** Generated Node Admin SDK operation action function for the 'SaveMonthlyReportArchive' Mutation. Allow users to execute without passing in DataConnect. */
export function saveMonthlyReportArchive(dc: DataConnect, vars: SaveMonthlyReportArchiveVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<SaveMonthlyReportArchiveData>>;
/** Generated Node Admin SDK operation action function for the 'SaveMonthlyReportArchive' Mutation. Allow users to pass in custom DataConnect instances. */
export function saveMonthlyReportArchive(vars: SaveMonthlyReportArchiveVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<SaveMonthlyReportArchiveData>>;

/** Generated Node Admin SDK operation action function for the 'ListEmployees' Query. Allow users to execute without passing in DataConnect. */
export function listEmployees(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<ListEmployeesData>>;
/** Generated Node Admin SDK operation action function for the 'ListEmployees' Query. Allow users to pass in custom DataConnect instances. */
export function listEmployees(options?: OperationOptions): Promise<ExecuteOperationResponse<ListEmployeesData>>;

/** Generated Node Admin SDK operation action function for the 'GetMyEmployeeProfile' Query. Allow users to execute without passing in DataConnect. */
export function getMyEmployeeProfile(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<GetMyEmployeeProfileData>>;
/** Generated Node Admin SDK operation action function for the 'GetMyEmployeeProfile' Query. Allow users to pass in custom DataConnect instances. */
export function getMyEmployeeProfile(options?: OperationOptions): Promise<ExecuteOperationResponse<GetMyEmployeeProfileData>>;

/** Generated Node Admin SDK operation action function for the 'GetMyDevice' Query. Allow users to execute without passing in DataConnect. */
export function getMyDevice(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<GetMyDeviceData>>;
/** Generated Node Admin SDK operation action function for the 'GetMyDevice' Query. Allow users to pass in custom DataConnect instances. */
export function getMyDevice(options?: OperationOptions): Promise<ExecuteOperationResponse<GetMyDeviceData>>;

/** Generated Node Admin SDK operation action function for the 'GetMyAttendance' Query. Allow users to execute without passing in DataConnect. */
export function getMyAttendance(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<GetMyAttendanceData>>;
/** Generated Node Admin SDK operation action function for the 'GetMyAttendance' Query. Allow users to pass in custom DataConnect instances. */
export function getMyAttendance(options?: OperationOptions): Promise<ExecuteOperationResponse<GetMyAttendanceData>>;

/** Generated Node Admin SDK operation action function for the 'ListAttendanceByRange' Query. Allow users to execute without passing in DataConnect. */
export function listAttendanceByRange(dc: DataConnect, vars: ListAttendanceByRangeVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<ListAttendanceByRangeData>>;
/** Generated Node Admin SDK operation action function for the 'ListAttendanceByRange' Query. Allow users to pass in custom DataConnect instances. */
export function listAttendanceByRange(vars: ListAttendanceByRangeVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<ListAttendanceByRangeData>>;

/** Generated Node Admin SDK operation action function for the 'ListAttendanceForEmployeeByRange' Query. Allow users to execute without passing in DataConnect. */
export function listAttendanceForEmployeeByRange(dc: DataConnect, vars: ListAttendanceForEmployeeByRangeVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<ListAttendanceForEmployeeByRangeData>>;
/** Generated Node Admin SDK operation action function for the 'ListAttendanceForEmployeeByRange' Query. Allow users to pass in custom DataConnect instances. */
export function listAttendanceForEmployeeByRange(vars: ListAttendanceForEmployeeByRangeVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<ListAttendanceForEmployeeByRangeData>>;

/** Generated Node Admin SDK operation action function for the 'GetMyVacations' Query. Allow users to execute without passing in DataConnect. */
export function getMyVacations(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<GetMyVacationsData>>;
/** Generated Node Admin SDK operation action function for the 'GetMyVacations' Query. Allow users to pass in custom DataConnect instances. */
export function getMyVacations(options?: OperationOptions): Promise<ExecuteOperationResponse<GetMyVacationsData>>;

/** Generated Node Admin SDK operation action function for the 'ListVacationRequests' Query. Allow users to execute without passing in DataConnect. */
export function listVacationRequests(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<ListVacationRequestsData>>;
/** Generated Node Admin SDK operation action function for the 'ListVacationRequests' Query. Allow users to pass in custom DataConnect instances. */
export function listVacationRequests(options?: OperationOptions): Promise<ExecuteOperationResponse<ListVacationRequestsData>>;

/** Generated Node Admin SDK operation action function for the 'ListOfficialHolidaysForRange' Query. Allow users to execute without passing in DataConnect. */
export function listOfficialHolidaysForRange(dc: DataConnect, vars: ListOfficialHolidaysForRangeVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<ListOfficialHolidaysForRangeData>>;
/** Generated Node Admin SDK operation action function for the 'ListOfficialHolidaysForRange' Query. Allow users to pass in custom DataConnect instances. */
export function listOfficialHolidaysForRange(vars: ListOfficialHolidaysForRangeVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<ListOfficialHolidaysForRangeData>>;

/** Generated Node Admin SDK operation action function for the 'GetOfficialHolidayById' Query. Allow users to execute without passing in DataConnect. */
export function getOfficialHolidayById(dc: DataConnect, vars: GetOfficialHolidayByIdVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetOfficialHolidayByIdData>>;
/** Generated Node Admin SDK operation action function for the 'GetOfficialHolidayById' Query. Allow users to pass in custom DataConnect instances. */
export function getOfficialHolidayById(vars: GetOfficialHolidayByIdVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetOfficialHolidayByIdData>>;

/** Generated Node Admin SDK operation action function for the 'GetActiveWorkLocation' Query. Allow users to execute without passing in DataConnect. */
export function getActiveWorkLocation(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<GetActiveWorkLocationData>>;
/** Generated Node Admin SDK operation action function for the 'GetActiveWorkLocation' Query. Allow users to pass in custom DataConnect instances. */
export function getActiveWorkLocation(options?: OperationOptions): Promise<ExecuteOperationResponse<GetActiveWorkLocationData>>;

/** Generated Node Admin SDK operation action function for the 'ListWeeklyHolidayRules' Query. Allow users to execute without passing in DataConnect. */
export function listWeeklyHolidayRules(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<ListWeeklyHolidayRulesData>>;
/** Generated Node Admin SDK operation action function for the 'ListWeeklyHolidayRules' Query. Allow users to pass in custom DataConnect instances. */
export function listWeeklyHolidayRules(options?: OperationOptions): Promise<ExecuteOperationResponse<ListWeeklyHolidayRulesData>>;

/** Generated Node Admin SDK operation action function for the 'ListModeratorAccess' Query. Allow users to execute without passing in DataConnect. */
export function listModeratorAccess(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<ListModeratorAccessData>>;
/** Generated Node Admin SDK operation action function for the 'ListModeratorAccess' Query. Allow users to pass in custom DataConnect instances. */
export function listModeratorAccess(options?: OperationOptions): Promise<ExecuteOperationResponse<ListModeratorAccessData>>;

/** Generated Node Admin SDK operation action function for the 'ListAdminLogs' Query. Allow users to execute without passing in DataConnect. */
export function listAdminLogs(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<ListAdminLogsData>>;
/** Generated Node Admin SDK operation action function for the 'ListAdminLogs' Query. Allow users to pass in custom DataConnect instances. */
export function listAdminLogs(options?: OperationOptions): Promise<ExecuteOperationResponse<ListAdminLogsData>>;

/** Generated Node Admin SDK operation action function for the 'ListMonthlyReports' Query. Allow users to execute without passing in DataConnect. */
export function listMonthlyReports(dc: DataConnect, options?: OperationOptions): Promise<ExecuteOperationResponse<ListMonthlyReportsData>>;
/** Generated Node Admin SDK operation action function for the 'ListMonthlyReports' Query. Allow users to pass in custom DataConnect instances. */
export function listMonthlyReports(options?: OperationOptions): Promise<ExecuteOperationResponse<ListMonthlyReportsData>>;

/** Generated Node Admin SDK operation action function for the 'GetMonthlyReportRows' Query. Allow users to execute without passing in DataConnect. */
export function getMonthlyReportRows(dc: DataConnect, vars: GetMonthlyReportRowsVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetMonthlyReportRowsData>>;
/** Generated Node Admin SDK operation action function for the 'GetMonthlyReportRows' Query. Allow users to pass in custom DataConnect instances. */
export function getMonthlyReportRows(vars: GetMonthlyReportRowsVariables, options?: OperationOptions): Promise<ExecuteOperationResponse<GetMonthlyReportRowsData>>;
