const { validateAdminArgs } = require('firebase-admin/data-connect');

const connectorConfig = {
  connector: 'attendance',
  serviceId: 'attendance',
  location: 'us-central1'
};
exports.connectorConfig = connectorConfig;

function createEmployee(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('CreateEmployee', inputVars, inputOpts);
}
exports.createEmployee = createEmployee;

function updateEmployee(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('UpdateEmployee', inputVars, inputOpts);
}
exports.updateEmployee = updateEmployee;

function deleteEmployee(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('DeleteEmployee', inputVars, inputOpts);
}
exports.deleteEmployee = deleteEmployee;

function resetEmployeeDevice(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('ResetEmployeeDevice', inputVars, inputOpts);
}
exports.resetEmployeeDevice = resetEmployeeDevice;

function registerMyDevice(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('RegisterMyDevice', inputVars, inputOpts);
}
exports.registerMyDevice = registerMyDevice;

function updateAttendance(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('UpdateAttendance', inputVars, inputOpts);
}
exports.updateAttendance = updateAttendance;

function createVacationRequest(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('CreateVacationRequest', inputVars, inputOpts);
}
exports.createVacationRequest = createVacationRequest;

function createAdminVacationRequest(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('CreateAdminVacationRequest', inputVars, inputOpts);
}
exports.createAdminVacationRequest = createAdminVacationRequest;

function deleteVacation(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('DeleteVacation', inputVars, inputOpts);
}
exports.deleteVacation = deleteVacation;

function updateVacationRequest(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('UpdateVacationRequest', inputVars, inputOpts);
}
exports.updateVacationRequest = updateVacationRequest;

function approveVacation(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('ApproveVacation', inputVars, inputOpts);
}
exports.approveVacation = approveVacation;

function rejectVacation(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('RejectVacation', inputVars, inputOpts);
}
exports.rejectVacation = rejectVacation;

function createOfficialHoliday(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('CreateOfficialHoliday', inputVars, inputOpts);
}
exports.createOfficialHoliday = createOfficialHoliday;

function updateOfficialHoliday(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('UpdateOfficialHoliday', inputVars, inputOpts);
}
exports.updateOfficialHoliday = updateOfficialHoliday;

function deleteOfficialHoliday(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('DeleteOfficialHoliday', inputVars, inputOpts);
}
exports.deleteOfficialHoliday = deleteOfficialHoliday;

function saveWeeklyHolidayRules(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('SaveWeeklyHolidayRules', inputVars, inputOpts);
}
exports.saveWeeklyHolidayRules = saveWeeklyHolidayRules;

function saveWorkLocation(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('SaveWorkLocation', inputVars, inputOpts);
}
exports.saveWorkLocation = saveWorkLocation;

function saveModeratorAccess(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('SaveModeratorAccess', inputVars, inputOpts);
}
exports.saveModeratorAccess = saveModeratorAccess;

function registerCheckIn(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('RegisterCheckIn', inputVars, inputOpts);
}
exports.registerCheckIn = registerCheckIn;

function registerCheckOut(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('RegisterCheckOut', inputVars, inputOpts);
}
exports.registerCheckOut = registerCheckOut;

function saveMonthlyReportArchive(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeMutation('SaveMonthlyReportArchive', inputVars, inputOpts);
}
exports.saveMonthlyReportArchive = saveMonthlyReportArchive;

function listEmployees(dcOrOptions, options) {
  const { dc: dcInstance, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrOptions, options, undefined);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('ListEmployees', undefined, inputOpts);
}
exports.listEmployees = listEmployees;

function getMyEmployeeProfile(dcOrOptions, options) {
  const { dc: dcInstance, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrOptions, options, undefined);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('GetMyEmployeeProfile', undefined, inputOpts);
}
exports.getMyEmployeeProfile = getMyEmployeeProfile;

function getMyDevice(dcOrOptions, options) {
  const { dc: dcInstance, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrOptions, options, undefined);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('GetMyDevice', undefined, inputOpts);
}
exports.getMyDevice = getMyDevice;

function getMyAttendance(dcOrOptions, options) {
  const { dc: dcInstance, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrOptions, options, undefined);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('GetMyAttendance', undefined, inputOpts);
}
exports.getMyAttendance = getMyAttendance;

function listAttendanceByRange(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('ListAttendanceByRange', inputVars, inputOpts);
}
exports.listAttendanceByRange = listAttendanceByRange;

function listAttendanceForEmployeeByRange(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('ListAttendanceForEmployeeByRange', inputVars, inputOpts);
}
exports.listAttendanceForEmployeeByRange = listAttendanceForEmployeeByRange;

function getMyVacations(dcOrOptions, options) {
  const { dc: dcInstance, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrOptions, options, undefined);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('GetMyVacations', undefined, inputOpts);
}
exports.getMyVacations = getMyVacations;

function listVacationRequests(dcOrOptions, options) {
  const { dc: dcInstance, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrOptions, options, undefined);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('ListVacationRequests', undefined, inputOpts);
}
exports.listVacationRequests = listVacationRequests;

function listOfficialHolidaysForRange(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('ListOfficialHolidaysForRange', inputVars, inputOpts);
}
exports.listOfficialHolidaysForRange = listOfficialHolidaysForRange;

function getOfficialHolidayById(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('GetOfficialHolidayById', inputVars, inputOpts);
}
exports.getOfficialHolidayById = getOfficialHolidayById;

function getActiveWorkLocation(dcOrOptions, options) {
  const { dc: dcInstance, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrOptions, options, undefined);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('GetActiveWorkLocation', undefined, inputOpts);
}
exports.getActiveWorkLocation = getActiveWorkLocation;

function listWeeklyHolidayRules(dcOrOptions, options) {
  const { dc: dcInstance, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrOptions, options, undefined);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('ListWeeklyHolidayRules', undefined, inputOpts);
}
exports.listWeeklyHolidayRules = listWeeklyHolidayRules;

function listModeratorAccess(dcOrOptions, options) {
  const { dc: dcInstance, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrOptions, options, undefined);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('ListModeratorAccess', undefined, inputOpts);
}
exports.listModeratorAccess = listModeratorAccess;

function listAdminLogs(dcOrOptions, options) {
  const { dc: dcInstance, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrOptions, options, undefined);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('ListAdminLogs', undefined, inputOpts);
}
exports.listAdminLogs = listAdminLogs;

function listMonthlyReports(dcOrOptions, options) {
  const { dc: dcInstance, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrOptions, options, undefined);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('ListMonthlyReports', undefined, inputOpts);
}
exports.listMonthlyReports = listMonthlyReports;

function getMonthlyReportRows(dcOrVarsOrOptions, varsOrOptions, options) {
  const { dc: dcInstance, vars: inputVars, options: inputOpts} = validateAdminArgs(connectorConfig, dcOrVarsOrOptions, varsOrOptions, options, true, true);
  dcInstance.useGen(true);
  return dcInstance.executeQuery('GetMonthlyReportRows', inputVars, inputOpts);
}
exports.getMonthlyReportRows = getMonthlyReportRows;
