import { ConnectorConfig, DataConnect, QueryRef, QueryPromise, ExecuteQueryOptions, MutationRef, MutationPromise } from 'firebase/data-connect';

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

interface CreateEmployeeRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateEmployeeVariables): MutationRef<CreateEmployeeData, CreateEmployeeVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateEmployeeVariables): MutationRef<CreateEmployeeData, CreateEmployeeVariables>;
  operationName: string;
}
export const createEmployeeRef: CreateEmployeeRef;

export function createEmployee(vars: CreateEmployeeVariables): MutationPromise<CreateEmployeeData, CreateEmployeeVariables>;
export function createEmployee(dc: DataConnect, vars: CreateEmployeeVariables): MutationPromise<CreateEmployeeData, CreateEmployeeVariables>;

interface UpdateEmployeeRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateEmployeeVariables): MutationRef<UpdateEmployeeData, UpdateEmployeeVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateEmployeeVariables): MutationRef<UpdateEmployeeData, UpdateEmployeeVariables>;
  operationName: string;
}
export const updateEmployeeRef: UpdateEmployeeRef;

export function updateEmployee(vars: UpdateEmployeeVariables): MutationPromise<UpdateEmployeeData, UpdateEmployeeVariables>;
export function updateEmployee(dc: DataConnect, vars: UpdateEmployeeVariables): MutationPromise<UpdateEmployeeData, UpdateEmployeeVariables>;

interface DeleteEmployeeRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteEmployeeVariables): MutationRef<DeleteEmployeeData, DeleteEmployeeVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteEmployeeVariables): MutationRef<DeleteEmployeeData, DeleteEmployeeVariables>;
  operationName: string;
}
export const deleteEmployeeRef: DeleteEmployeeRef;

export function deleteEmployee(vars: DeleteEmployeeVariables): MutationPromise<DeleteEmployeeData, DeleteEmployeeVariables>;
export function deleteEmployee(dc: DataConnect, vars: DeleteEmployeeVariables): MutationPromise<DeleteEmployeeData, DeleteEmployeeVariables>;

interface ResetEmployeeDeviceRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: ResetEmployeeDeviceVariables): MutationRef<ResetEmployeeDeviceData, ResetEmployeeDeviceVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: ResetEmployeeDeviceVariables): MutationRef<ResetEmployeeDeviceData, ResetEmployeeDeviceVariables>;
  operationName: string;
}
export const resetEmployeeDeviceRef: ResetEmployeeDeviceRef;

export function resetEmployeeDevice(vars: ResetEmployeeDeviceVariables): MutationPromise<ResetEmployeeDeviceData, ResetEmployeeDeviceVariables>;
export function resetEmployeeDevice(dc: DataConnect, vars: ResetEmployeeDeviceVariables): MutationPromise<ResetEmployeeDeviceData, ResetEmployeeDeviceVariables>;

interface RegisterMyDeviceRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: RegisterMyDeviceVariables): MutationRef<RegisterMyDeviceData, RegisterMyDeviceVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: RegisterMyDeviceVariables): MutationRef<RegisterMyDeviceData, RegisterMyDeviceVariables>;
  operationName: string;
}
export const registerMyDeviceRef: RegisterMyDeviceRef;

export function registerMyDevice(vars: RegisterMyDeviceVariables): MutationPromise<RegisterMyDeviceData, RegisterMyDeviceVariables>;
export function registerMyDevice(dc: DataConnect, vars: RegisterMyDeviceVariables): MutationPromise<RegisterMyDeviceData, RegisterMyDeviceVariables>;

interface UpdateAttendanceRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateAttendanceVariables): MutationRef<UpdateAttendanceData, UpdateAttendanceVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateAttendanceVariables): MutationRef<UpdateAttendanceData, UpdateAttendanceVariables>;
  operationName: string;
}
export const updateAttendanceRef: UpdateAttendanceRef;

export function updateAttendance(vars: UpdateAttendanceVariables): MutationPromise<UpdateAttendanceData, UpdateAttendanceVariables>;
export function updateAttendance(dc: DataConnect, vars: UpdateAttendanceVariables): MutationPromise<UpdateAttendanceData, UpdateAttendanceVariables>;

interface CreateVacationRequestRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateVacationRequestVariables): MutationRef<CreateVacationRequestData, CreateVacationRequestVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateVacationRequestVariables): MutationRef<CreateVacationRequestData, CreateVacationRequestVariables>;
  operationName: string;
}
export const createVacationRequestRef: CreateVacationRequestRef;

export function createVacationRequest(vars: CreateVacationRequestVariables): MutationPromise<CreateVacationRequestData, CreateVacationRequestVariables>;
export function createVacationRequest(dc: DataConnect, vars: CreateVacationRequestVariables): MutationPromise<CreateVacationRequestData, CreateVacationRequestVariables>;

interface CreateAdminVacationRequestRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateAdminVacationRequestVariables): MutationRef<CreateAdminVacationRequestData, CreateAdminVacationRequestVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateAdminVacationRequestVariables): MutationRef<CreateAdminVacationRequestData, CreateAdminVacationRequestVariables>;
  operationName: string;
}
export const createAdminVacationRequestRef: CreateAdminVacationRequestRef;

export function createAdminVacationRequest(vars: CreateAdminVacationRequestVariables): MutationPromise<CreateAdminVacationRequestData, CreateAdminVacationRequestVariables>;
export function createAdminVacationRequest(dc: DataConnect, vars: CreateAdminVacationRequestVariables): MutationPromise<CreateAdminVacationRequestData, CreateAdminVacationRequestVariables>;

interface DeleteVacationRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteVacationVariables): MutationRef<DeleteVacationData, DeleteVacationVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteVacationVariables): MutationRef<DeleteVacationData, DeleteVacationVariables>;
  operationName: string;
}
export const deleteVacationRef: DeleteVacationRef;

export function deleteVacation(vars: DeleteVacationVariables): MutationPromise<DeleteVacationData, DeleteVacationVariables>;
export function deleteVacation(dc: DataConnect, vars: DeleteVacationVariables): MutationPromise<DeleteVacationData, DeleteVacationVariables>;

interface UpdateVacationRequestRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateVacationRequestVariables): MutationRef<UpdateVacationRequestData, UpdateVacationRequestVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateVacationRequestVariables): MutationRef<UpdateVacationRequestData, UpdateVacationRequestVariables>;
  operationName: string;
}
export const updateVacationRequestRef: UpdateVacationRequestRef;

export function updateVacationRequest(vars: UpdateVacationRequestVariables): MutationPromise<UpdateVacationRequestData, UpdateVacationRequestVariables>;
export function updateVacationRequest(dc: DataConnect, vars: UpdateVacationRequestVariables): MutationPromise<UpdateVacationRequestData, UpdateVacationRequestVariables>;

interface ApproveVacationRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: ApproveVacationVariables): MutationRef<ApproveVacationData, ApproveVacationVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: ApproveVacationVariables): MutationRef<ApproveVacationData, ApproveVacationVariables>;
  operationName: string;
}
export const approveVacationRef: ApproveVacationRef;

export function approveVacation(vars: ApproveVacationVariables): MutationPromise<ApproveVacationData, ApproveVacationVariables>;
export function approveVacation(dc: DataConnect, vars: ApproveVacationVariables): MutationPromise<ApproveVacationData, ApproveVacationVariables>;

interface RejectVacationRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: RejectVacationVariables): MutationRef<RejectVacationData, RejectVacationVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: RejectVacationVariables): MutationRef<RejectVacationData, RejectVacationVariables>;
  operationName: string;
}
export const rejectVacationRef: RejectVacationRef;

export function rejectVacation(vars: RejectVacationVariables): MutationPromise<RejectVacationData, RejectVacationVariables>;
export function rejectVacation(dc: DataConnect, vars: RejectVacationVariables): MutationPromise<RejectVacationData, RejectVacationVariables>;

interface CreateOfficialHolidayRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateOfficialHolidayVariables): MutationRef<CreateOfficialHolidayData, CreateOfficialHolidayVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateOfficialHolidayVariables): MutationRef<CreateOfficialHolidayData, CreateOfficialHolidayVariables>;
  operationName: string;
}
export const createOfficialHolidayRef: CreateOfficialHolidayRef;

export function createOfficialHoliday(vars: CreateOfficialHolidayVariables): MutationPromise<CreateOfficialHolidayData, CreateOfficialHolidayVariables>;
export function createOfficialHoliday(dc: DataConnect, vars: CreateOfficialHolidayVariables): MutationPromise<CreateOfficialHolidayData, CreateOfficialHolidayVariables>;

interface UpdateOfficialHolidayRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateOfficialHolidayVariables): MutationRef<UpdateOfficialHolidayData, UpdateOfficialHolidayVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateOfficialHolidayVariables): MutationRef<UpdateOfficialHolidayData, UpdateOfficialHolidayVariables>;
  operationName: string;
}
export const updateOfficialHolidayRef: UpdateOfficialHolidayRef;

export function updateOfficialHoliday(vars: UpdateOfficialHolidayVariables): MutationPromise<UpdateOfficialHolidayData, UpdateOfficialHolidayVariables>;
export function updateOfficialHoliday(dc: DataConnect, vars: UpdateOfficialHolidayVariables): MutationPromise<UpdateOfficialHolidayData, UpdateOfficialHolidayVariables>;

interface DeleteOfficialHolidayRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteOfficialHolidayVariables): MutationRef<DeleteOfficialHolidayData, DeleteOfficialHolidayVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteOfficialHolidayVariables): MutationRef<DeleteOfficialHolidayData, DeleteOfficialHolidayVariables>;
  operationName: string;
}
export const deleteOfficialHolidayRef: DeleteOfficialHolidayRef;

export function deleteOfficialHoliday(vars: DeleteOfficialHolidayVariables): MutationPromise<DeleteOfficialHolidayData, DeleteOfficialHolidayVariables>;
export function deleteOfficialHoliday(dc: DataConnect, vars: DeleteOfficialHolidayVariables): MutationPromise<DeleteOfficialHolidayData, DeleteOfficialHolidayVariables>;

interface SaveWeeklyHolidayRulesRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: SaveWeeklyHolidayRulesVariables): MutationRef<SaveWeeklyHolidayRulesData, SaveWeeklyHolidayRulesVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: SaveWeeklyHolidayRulesVariables): MutationRef<SaveWeeklyHolidayRulesData, SaveWeeklyHolidayRulesVariables>;
  operationName: string;
}
export const saveWeeklyHolidayRulesRef: SaveWeeklyHolidayRulesRef;

export function saveWeeklyHolidayRules(vars: SaveWeeklyHolidayRulesVariables): MutationPromise<SaveWeeklyHolidayRulesData, SaveWeeklyHolidayRulesVariables>;
export function saveWeeklyHolidayRules(dc: DataConnect, vars: SaveWeeklyHolidayRulesVariables): MutationPromise<SaveWeeklyHolidayRulesData, SaveWeeklyHolidayRulesVariables>;

interface SaveWorkLocationRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: SaveWorkLocationVariables): MutationRef<SaveWorkLocationData, SaveWorkLocationVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: SaveWorkLocationVariables): MutationRef<SaveWorkLocationData, SaveWorkLocationVariables>;
  operationName: string;
}
export const saveWorkLocationRef: SaveWorkLocationRef;

export function saveWorkLocation(vars: SaveWorkLocationVariables): MutationPromise<SaveWorkLocationData, SaveWorkLocationVariables>;
export function saveWorkLocation(dc: DataConnect, vars: SaveWorkLocationVariables): MutationPromise<SaveWorkLocationData, SaveWorkLocationVariables>;

interface SaveModeratorAccessRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: SaveModeratorAccessVariables): MutationRef<SaveModeratorAccessData, SaveModeratorAccessVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: SaveModeratorAccessVariables): MutationRef<SaveModeratorAccessData, SaveModeratorAccessVariables>;
  operationName: string;
}
export const saveModeratorAccessRef: SaveModeratorAccessRef;

export function saveModeratorAccess(vars: SaveModeratorAccessVariables): MutationPromise<SaveModeratorAccessData, SaveModeratorAccessVariables>;
export function saveModeratorAccess(dc: DataConnect, vars: SaveModeratorAccessVariables): MutationPromise<SaveModeratorAccessData, SaveModeratorAccessVariables>;

interface RegisterCheckInRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: RegisterCheckInVariables): MutationRef<RegisterCheckInData, RegisterCheckInVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: RegisterCheckInVariables): MutationRef<RegisterCheckInData, RegisterCheckInVariables>;
  operationName: string;
}
export const registerCheckInRef: RegisterCheckInRef;

export function registerCheckIn(vars: RegisterCheckInVariables): MutationPromise<RegisterCheckInData, RegisterCheckInVariables>;
export function registerCheckIn(dc: DataConnect, vars: RegisterCheckInVariables): MutationPromise<RegisterCheckInData, RegisterCheckInVariables>;

interface RegisterCheckOutRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: RegisterCheckOutVariables): MutationRef<RegisterCheckOutData, RegisterCheckOutVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: RegisterCheckOutVariables): MutationRef<RegisterCheckOutData, RegisterCheckOutVariables>;
  operationName: string;
}
export const registerCheckOutRef: RegisterCheckOutRef;

export function registerCheckOut(vars: RegisterCheckOutVariables): MutationPromise<RegisterCheckOutData, RegisterCheckOutVariables>;
export function registerCheckOut(dc: DataConnect, vars: RegisterCheckOutVariables): MutationPromise<RegisterCheckOutData, RegisterCheckOutVariables>;

interface SaveMonthlyReportArchiveRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: SaveMonthlyReportArchiveVariables): MutationRef<SaveMonthlyReportArchiveData, SaveMonthlyReportArchiveVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: SaveMonthlyReportArchiveVariables): MutationRef<SaveMonthlyReportArchiveData, SaveMonthlyReportArchiveVariables>;
  operationName: string;
}
export const saveMonthlyReportArchiveRef: SaveMonthlyReportArchiveRef;

export function saveMonthlyReportArchive(vars: SaveMonthlyReportArchiveVariables): MutationPromise<SaveMonthlyReportArchiveData, SaveMonthlyReportArchiveVariables>;
export function saveMonthlyReportArchive(dc: DataConnect, vars: SaveMonthlyReportArchiveVariables): MutationPromise<SaveMonthlyReportArchiveData, SaveMonthlyReportArchiveVariables>;

interface ListEmployeesRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListEmployeesData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListEmployeesData, undefined>;
  operationName: string;
}
export const listEmployeesRef: ListEmployeesRef;

export function listEmployees(options?: ExecuteQueryOptions): QueryPromise<ListEmployeesData, undefined>;
export function listEmployees(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListEmployeesData, undefined>;

interface GetMyEmployeeProfileRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<GetMyEmployeeProfileData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<GetMyEmployeeProfileData, undefined>;
  operationName: string;
}
export const getMyEmployeeProfileRef: GetMyEmployeeProfileRef;

export function getMyEmployeeProfile(options?: ExecuteQueryOptions): QueryPromise<GetMyEmployeeProfileData, undefined>;
export function getMyEmployeeProfile(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<GetMyEmployeeProfileData, undefined>;

interface GetMyDeviceRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<GetMyDeviceData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<GetMyDeviceData, undefined>;
  operationName: string;
}
export const getMyDeviceRef: GetMyDeviceRef;

export function getMyDevice(options?: ExecuteQueryOptions): QueryPromise<GetMyDeviceData, undefined>;
export function getMyDevice(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<GetMyDeviceData, undefined>;

interface GetMyAttendanceRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<GetMyAttendanceData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<GetMyAttendanceData, undefined>;
  operationName: string;
}
export const getMyAttendanceRef: GetMyAttendanceRef;

export function getMyAttendance(options?: ExecuteQueryOptions): QueryPromise<GetMyAttendanceData, undefined>;
export function getMyAttendance(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<GetMyAttendanceData, undefined>;

interface ListAttendanceByRangeRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: ListAttendanceByRangeVariables): QueryRef<ListAttendanceByRangeData, ListAttendanceByRangeVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: ListAttendanceByRangeVariables): QueryRef<ListAttendanceByRangeData, ListAttendanceByRangeVariables>;
  operationName: string;
}
export const listAttendanceByRangeRef: ListAttendanceByRangeRef;

export function listAttendanceByRange(vars: ListAttendanceByRangeVariables, options?: ExecuteQueryOptions): QueryPromise<ListAttendanceByRangeData, ListAttendanceByRangeVariables>;
export function listAttendanceByRange(dc: DataConnect, vars: ListAttendanceByRangeVariables, options?: ExecuteQueryOptions): QueryPromise<ListAttendanceByRangeData, ListAttendanceByRangeVariables>;

interface ListAttendanceForEmployeeByRangeRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: ListAttendanceForEmployeeByRangeVariables): QueryRef<ListAttendanceForEmployeeByRangeData, ListAttendanceForEmployeeByRangeVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: ListAttendanceForEmployeeByRangeVariables): QueryRef<ListAttendanceForEmployeeByRangeData, ListAttendanceForEmployeeByRangeVariables>;
  operationName: string;
}
export const listAttendanceForEmployeeByRangeRef: ListAttendanceForEmployeeByRangeRef;

export function listAttendanceForEmployeeByRange(vars: ListAttendanceForEmployeeByRangeVariables, options?: ExecuteQueryOptions): QueryPromise<ListAttendanceForEmployeeByRangeData, ListAttendanceForEmployeeByRangeVariables>;
export function listAttendanceForEmployeeByRange(dc: DataConnect, vars: ListAttendanceForEmployeeByRangeVariables, options?: ExecuteQueryOptions): QueryPromise<ListAttendanceForEmployeeByRangeData, ListAttendanceForEmployeeByRangeVariables>;

interface GetMyVacationsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<GetMyVacationsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<GetMyVacationsData, undefined>;
  operationName: string;
}
export const getMyVacationsRef: GetMyVacationsRef;

export function getMyVacations(options?: ExecuteQueryOptions): QueryPromise<GetMyVacationsData, undefined>;
export function getMyVacations(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<GetMyVacationsData, undefined>;

interface ListVacationRequestsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListVacationRequestsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListVacationRequestsData, undefined>;
  operationName: string;
}
export const listVacationRequestsRef: ListVacationRequestsRef;

export function listVacationRequests(options?: ExecuteQueryOptions): QueryPromise<ListVacationRequestsData, undefined>;
export function listVacationRequests(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListVacationRequestsData, undefined>;

interface ListOfficialHolidaysForRangeRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: ListOfficialHolidaysForRangeVariables): QueryRef<ListOfficialHolidaysForRangeData, ListOfficialHolidaysForRangeVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: ListOfficialHolidaysForRangeVariables): QueryRef<ListOfficialHolidaysForRangeData, ListOfficialHolidaysForRangeVariables>;
  operationName: string;
}
export const listOfficialHolidaysForRangeRef: ListOfficialHolidaysForRangeRef;

export function listOfficialHolidaysForRange(vars: ListOfficialHolidaysForRangeVariables, options?: ExecuteQueryOptions): QueryPromise<ListOfficialHolidaysForRangeData, ListOfficialHolidaysForRangeVariables>;
export function listOfficialHolidaysForRange(dc: DataConnect, vars: ListOfficialHolidaysForRangeVariables, options?: ExecuteQueryOptions): QueryPromise<ListOfficialHolidaysForRangeData, ListOfficialHolidaysForRangeVariables>;

interface GetOfficialHolidayByIdRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetOfficialHolidayByIdVariables): QueryRef<GetOfficialHolidayByIdData, GetOfficialHolidayByIdVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetOfficialHolidayByIdVariables): QueryRef<GetOfficialHolidayByIdData, GetOfficialHolidayByIdVariables>;
  operationName: string;
}
export const getOfficialHolidayByIdRef: GetOfficialHolidayByIdRef;

export function getOfficialHolidayById(vars: GetOfficialHolidayByIdVariables, options?: ExecuteQueryOptions): QueryPromise<GetOfficialHolidayByIdData, GetOfficialHolidayByIdVariables>;
export function getOfficialHolidayById(dc: DataConnect, vars: GetOfficialHolidayByIdVariables, options?: ExecuteQueryOptions): QueryPromise<GetOfficialHolidayByIdData, GetOfficialHolidayByIdVariables>;

interface GetActiveWorkLocationRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<GetActiveWorkLocationData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<GetActiveWorkLocationData, undefined>;
  operationName: string;
}
export const getActiveWorkLocationRef: GetActiveWorkLocationRef;

export function getActiveWorkLocation(options?: ExecuteQueryOptions): QueryPromise<GetActiveWorkLocationData, undefined>;
export function getActiveWorkLocation(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<GetActiveWorkLocationData, undefined>;

interface ListWeeklyHolidayRulesRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListWeeklyHolidayRulesData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListWeeklyHolidayRulesData, undefined>;
  operationName: string;
}
export const listWeeklyHolidayRulesRef: ListWeeklyHolidayRulesRef;

export function listWeeklyHolidayRules(options?: ExecuteQueryOptions): QueryPromise<ListWeeklyHolidayRulesData, undefined>;
export function listWeeklyHolidayRules(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListWeeklyHolidayRulesData, undefined>;

interface ListModeratorAccessRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListModeratorAccessData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListModeratorAccessData, undefined>;
  operationName: string;
}
export const listModeratorAccessRef: ListModeratorAccessRef;

export function listModeratorAccess(options?: ExecuteQueryOptions): QueryPromise<ListModeratorAccessData, undefined>;
export function listModeratorAccess(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListModeratorAccessData, undefined>;

interface ListAdminLogsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListAdminLogsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListAdminLogsData, undefined>;
  operationName: string;
}
export const listAdminLogsRef: ListAdminLogsRef;

export function listAdminLogs(options?: ExecuteQueryOptions): QueryPromise<ListAdminLogsData, undefined>;
export function listAdminLogs(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListAdminLogsData, undefined>;

interface ListMonthlyReportsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListMonthlyReportsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListMonthlyReportsData, undefined>;
  operationName: string;
}
export const listMonthlyReportsRef: ListMonthlyReportsRef;

export function listMonthlyReports(options?: ExecuteQueryOptions): QueryPromise<ListMonthlyReportsData, undefined>;
export function listMonthlyReports(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListMonthlyReportsData, undefined>;

interface GetMonthlyReportRowsRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetMonthlyReportRowsVariables): QueryRef<GetMonthlyReportRowsData, GetMonthlyReportRowsVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetMonthlyReportRowsVariables): QueryRef<GetMonthlyReportRowsData, GetMonthlyReportRowsVariables>;
  operationName: string;
}
export const getMonthlyReportRowsRef: GetMonthlyReportRowsRef;

export function getMonthlyReportRows(vars: GetMonthlyReportRowsVariables, options?: ExecuteQueryOptions): QueryPromise<GetMonthlyReportRowsData, GetMonthlyReportRowsVariables>;
export function getMonthlyReportRows(dc: DataConnect, vars: GetMonthlyReportRowsVariables, options?: ExecuteQueryOptions): QueryPromise<GetMonthlyReportRowsData, GetMonthlyReportRowsVariables>;
