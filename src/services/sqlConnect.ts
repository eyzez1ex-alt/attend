import type { DataConnect } from 'firebase/data-connect'
import * as connector from '../dataconnect/generated'
import type { ApiError, ApiResult } from './api'
import { firebaseDataConnect } from './firebase'

type OperationResponse = PromiseLike<{ data: unknown }>
type QueryOperation = (database: DataConnect, variables: Record<string, unknown>) => OperationResponse
type MutationOperation = (database: DataConnect, variables: Record<string, unknown>) => OperationResponse

const queries: Record<string, QueryOperation> = {
  ListEmployees: database => connector.listEmployees(database),
  GetMyEmployeeProfile: database => connector.getMyEmployeeProfile(database),
  GetMyDevice: database => connector.getMyDevice(database),
  GetMyAttendance: database => connector.getMyAttendance(database),
  ListAttendanceByRange: (database, variables) => connector.listAttendanceByRange(database, variables as unknown as connector.ListAttendanceByRangeVariables),
  ListAttendanceForEmployeeByRange: (database, variables) => connector.listAttendanceForEmployeeByRange(database, variables as unknown as connector.ListAttendanceForEmployeeByRangeVariables),
  GetMyVacations: database => connector.getMyVacations(database),
  ListVacationRequests: database => connector.listVacationRequests(database),
  ListOfficialHolidaysForRange: (database, variables) => connector.listOfficialHolidaysForRange(database, variables as unknown as connector.ListOfficialHolidaysForRangeVariables),
  GetOfficialHolidayById: (database, variables) => connector.getOfficialHolidayById(database, variables as unknown as connector.GetOfficialHolidayByIdVariables),
  GetActiveWorkLocation: database => connector.getActiveWorkLocation(database),
  ListWeeklyHolidayRules: database => connector.listWeeklyHolidayRules(database),
  ListModeratorAccess: database => connector.listModeratorAccess(database),
  ListAdminLogs: database => connector.listAdminLogs(database),
  ListMonthlyReports: database => connector.listMonthlyReports(database),
}

const mutations: Record<string, MutationOperation> = {
  CreateEmployee: (database, variables) => connector.createEmployee(database, variables as unknown as connector.CreateEmployeeVariables),
  UpdateEmployee: (database, variables) => connector.updateEmployee(database, variables as unknown as connector.UpdateEmployeeVariables),
  DeleteEmployee: (database, variables) => connector.deleteEmployee(database, variables as unknown as connector.DeleteEmployeeVariables),
  ResetEmployeeDevice: (database, variables) => connector.resetEmployeeDevice(database, variables as unknown as connector.ResetEmployeeDeviceVariables),
  RegisterMyDevice: (database, variables) => connector.registerMyDevice(database, variables as unknown as connector.RegisterMyDeviceVariables),
  UpdateAttendance: (database, variables) => connector.updateAttendance(database, variables as unknown as connector.UpdateAttendanceVariables),
  CreateVacationRequest: (database, variables) => connector.createVacationRequest(database, variables as unknown as connector.CreateVacationRequestVariables),
  CreateAdminVacationRequest: (database, variables) => connector.createAdminVacationRequest(database, variables as unknown as connector.CreateAdminVacationRequestVariables),
  DeleteVacation: (database, variables) => connector.deleteVacation(database, variables as unknown as connector.DeleteVacationVariables),
  UpdateVacationRequest: (database, variables) => connector.updateVacationRequest(database, variables as unknown as connector.UpdateVacationRequestVariables),
  ApproveVacation: (database, variables) => connector.approveVacation(database, variables as unknown as connector.ApproveVacationVariables),
  RejectVacation: (database, variables) => connector.rejectVacation(database, variables as unknown as connector.RejectVacationVariables),
  CreateOfficialHoliday: (database, variables) => connector.createOfficialHoliday(database, variables as unknown as connector.CreateOfficialHolidayVariables),
  UpdateOfficialHoliday: (database, variables) => connector.updateOfficialHoliday(database, variables as unknown as connector.UpdateOfficialHolidayVariables),
  DeleteOfficialHoliday: (database, variables) => connector.deleteOfficialHoliday(database, variables as unknown as connector.DeleteOfficialHolidayVariables),
  SaveWeeklyHolidayRules: (database, variables) => connector.saveWeeklyHolidayRules(database, variables as unknown as connector.SaveWeeklyHolidayRulesVariables),
  SaveWorkLocation: (database, variables) => connector.saveWorkLocation(database, variables as unknown as connector.SaveWorkLocationVariables),
  SaveModeratorAccess: (database, variables) => connector.saveModeratorAccess(database, variables as unknown as connector.SaveModeratorAccessVariables),
  RegisterCheckIn: (database, variables) => connector.registerCheckIn(database, variables as unknown as connector.RegisterCheckInVariables),
  RegisterCheckOut: (database, variables) => connector.registerCheckOut(database, variables as unknown as connector.RegisterCheckOutVariables),
}

function apiError(error: unknown): ApiError {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : 'DATACONNECT_ERROR'
  const message = error instanceof Error ? error.message : 'تعذر الاتصال بقاعدة PostgreSQL عبر Firebase SQL Connect.'
  if (/MISSING_SCHEMA|Schema is required/i.test(message)) {
    return { code: 'DATACONNECT_SCHEMA_MISSING', message: 'لم يُنشر مخطط قاعدة الحضور بعد. أضف ملف الموظف بعد تهيئة Cloud SQL ونشر خدمة SQL Connect.' }
  }
  if (/مرتبط بجهاز آخر|another device/i.test(message)) {
    return { code: 'DEVICE_ALREADY_BOUND', message: 'هذا الحساب مرتبط بجهاز آخر. اطلب من مسؤول النظام إعادة تعيين الجهاز قبل استخدام جهاز جديد.' }
  }
  return {
    code,
    message: code.includes('unauthorized') || code.includes('permission-denied')
      ? 'رفضت قواعد SQL Connect هذا الإجراء. تحقق من توثيق البريد ودور الحساب.'
      : message,
  }
}

function missingOperation(operation: string): ApiError {
  return { code: 'DATACONNECT_OPERATION_MISSING', message: `العملية ${operation} غير موجودة في SDK المولد. شغّل firebase dataconnect:sdk:generate.` }
}

export async function runQuery<TData, TVariables extends object>(
  operation: string,
  variables: TVariables,
): Promise<ApiResult<TData>> {
  if (!firebaseDataConnect) return { data: null, error: { code: 'DATACONNECT_NOT_CONFIGURED', message: 'Firebase SQL Connect غير مهيأ. أنشئ خدمة SQL Connect وCloud SQL ثم تحقق من معرف الخدمة والمنطقة والموصل في إعدادات المشروع.' } }
  const call = queries[operation]
  if (!call) return { data: null, error: missingOperation(operation) }
  try {
    const result = await call(firebaseDataConnect, variables as Record<string, unknown>)
    return { data: result.data as TData, error: null }
  } catch (error) {
    return { data: null, error: apiError(error) }
  }
}

export async function runMutation<TData, TVariables extends object>(
  operation: string,
  variables: TVariables,
): Promise<ApiResult<TData>> {
  if (!firebaseDataConnect) return { data: null, error: { code: 'DATACONNECT_NOT_CONFIGURED', message: 'Firebase SQL Connect غير مهيأ. أنشئ خدمة SQL Connect وCloud SQL ثم تحقق من معرف الخدمة والمنطقة والموصل في إعدادات المشروع.' } }
  const call = mutations[operation]
  if (!call) return { data: null, error: missingOperation(operation) }
  try {
    const result = await call(firebaseDataConnect, variables as Record<string, unknown>)
    return { data: result.data as TData, error: null }
  } catch (error) {
    return { data: null, error: apiError(error) }
  }
}
