const { queryRef, executeQuery, validateArgsWithOptions, mutationRef, executeMutation, validateArgs } = require('firebase/data-connect');

const connectorConfig = {
  connector: 'attendance',
  service: 'attendance',
  location: 'us-central1'
};
exports.connectorConfig = connectorConfig;

const createEmployeeRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateEmployee', inputVars);
}
createEmployeeRef.operationName = 'CreateEmployee';
exports.createEmployeeRef = createEmployeeRef;

exports.createEmployee = function createEmployee(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(createEmployeeRef(dcInstance, inputVars));
}
;

const updateEmployeeRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'UpdateEmployee', inputVars);
}
updateEmployeeRef.operationName = 'UpdateEmployee';
exports.updateEmployeeRef = updateEmployeeRef;

exports.updateEmployee = function updateEmployee(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(updateEmployeeRef(dcInstance, inputVars));
}
;

const deleteEmployeeRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'DeleteEmployee', inputVars);
}
deleteEmployeeRef.operationName = 'DeleteEmployee';
exports.deleteEmployeeRef = deleteEmployeeRef;

exports.deleteEmployee = function deleteEmployee(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(deleteEmployeeRef(dcInstance, inputVars));
}
;

const resetEmployeeDeviceRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'ResetEmployeeDevice', inputVars);
}
resetEmployeeDeviceRef.operationName = 'ResetEmployeeDevice';
exports.resetEmployeeDeviceRef = resetEmployeeDeviceRef;

exports.resetEmployeeDevice = function resetEmployeeDevice(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(resetEmployeeDeviceRef(dcInstance, inputVars));
}
;

const registerMyDeviceRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'RegisterMyDevice', inputVars);
}
registerMyDeviceRef.operationName = 'RegisterMyDevice';
exports.registerMyDeviceRef = registerMyDeviceRef;

exports.registerMyDevice = function registerMyDevice(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(registerMyDeviceRef(dcInstance, inputVars));
}
;

const updateAttendanceRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'UpdateAttendance', inputVars);
}
updateAttendanceRef.operationName = 'UpdateAttendance';
exports.updateAttendanceRef = updateAttendanceRef;

exports.updateAttendance = function updateAttendance(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(updateAttendanceRef(dcInstance, inputVars));
}
;

const createVacationRequestRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateVacationRequest', inputVars);
}
createVacationRequestRef.operationName = 'CreateVacationRequest';
exports.createVacationRequestRef = createVacationRequestRef;

exports.createVacationRequest = function createVacationRequest(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(createVacationRequestRef(dcInstance, inputVars));
}
;

const createAdminVacationRequestRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateAdminVacationRequest', inputVars);
}
createAdminVacationRequestRef.operationName = 'CreateAdminVacationRequest';
exports.createAdminVacationRequestRef = createAdminVacationRequestRef;

exports.createAdminVacationRequest = function createAdminVacationRequest(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(createAdminVacationRequestRef(dcInstance, inputVars));
}
;

const deleteVacationRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'DeleteVacation', inputVars);
}
deleteVacationRef.operationName = 'DeleteVacation';
exports.deleteVacationRef = deleteVacationRef;

exports.deleteVacation = function deleteVacation(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(deleteVacationRef(dcInstance, inputVars));
}
;

const updateVacationRequestRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'UpdateVacationRequest', inputVars);
}
updateVacationRequestRef.operationName = 'UpdateVacationRequest';
exports.updateVacationRequestRef = updateVacationRequestRef;

exports.updateVacationRequest = function updateVacationRequest(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(updateVacationRequestRef(dcInstance, inputVars));
}
;

const approveVacationRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'ApproveVacation', inputVars);
}
approveVacationRef.operationName = 'ApproveVacation';
exports.approveVacationRef = approveVacationRef;

exports.approveVacation = function approveVacation(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(approveVacationRef(dcInstance, inputVars));
}
;

const rejectVacationRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'RejectVacation', inputVars);
}
rejectVacationRef.operationName = 'RejectVacation';
exports.rejectVacationRef = rejectVacationRef;

exports.rejectVacation = function rejectVacation(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(rejectVacationRef(dcInstance, inputVars));
}
;

const createOfficialHolidayRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateOfficialHoliday', inputVars);
}
createOfficialHolidayRef.operationName = 'CreateOfficialHoliday';
exports.createOfficialHolidayRef = createOfficialHolidayRef;

exports.createOfficialHoliday = function createOfficialHoliday(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(createOfficialHolidayRef(dcInstance, inputVars));
}
;

const updateOfficialHolidayRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'UpdateOfficialHoliday', inputVars);
}
updateOfficialHolidayRef.operationName = 'UpdateOfficialHoliday';
exports.updateOfficialHolidayRef = updateOfficialHolidayRef;

exports.updateOfficialHoliday = function updateOfficialHoliday(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(updateOfficialHolidayRef(dcInstance, inputVars));
}
;

const deleteOfficialHolidayRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'DeleteOfficialHoliday', inputVars);
}
deleteOfficialHolidayRef.operationName = 'DeleteOfficialHoliday';
exports.deleteOfficialHolidayRef = deleteOfficialHolidayRef;

exports.deleteOfficialHoliday = function deleteOfficialHoliday(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(deleteOfficialHolidayRef(dcInstance, inputVars));
}
;

const saveWeeklyHolidayRulesRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'SaveWeeklyHolidayRules', inputVars);
}
saveWeeklyHolidayRulesRef.operationName = 'SaveWeeklyHolidayRules';
exports.saveWeeklyHolidayRulesRef = saveWeeklyHolidayRulesRef;

exports.saveWeeklyHolidayRules = function saveWeeklyHolidayRules(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(saveWeeklyHolidayRulesRef(dcInstance, inputVars));
}
;

const saveWorkLocationRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'SaveWorkLocation', inputVars);
}
saveWorkLocationRef.operationName = 'SaveWorkLocation';
exports.saveWorkLocationRef = saveWorkLocationRef;

exports.saveWorkLocation = function saveWorkLocation(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(saveWorkLocationRef(dcInstance, inputVars));
}
;

const saveModeratorAccessRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'SaveModeratorAccess', inputVars);
}
saveModeratorAccessRef.operationName = 'SaveModeratorAccess';
exports.saveModeratorAccessRef = saveModeratorAccessRef;

exports.saveModeratorAccess = function saveModeratorAccess(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(saveModeratorAccessRef(dcInstance, inputVars));
}
;

const registerCheckInRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'RegisterCheckIn', inputVars);
}
registerCheckInRef.operationName = 'RegisterCheckIn';
exports.registerCheckInRef = registerCheckInRef;

exports.registerCheckIn = function registerCheckIn(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(registerCheckInRef(dcInstance, inputVars));
}
;

const registerCheckOutRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'RegisterCheckOut', inputVars);
}
registerCheckOutRef.operationName = 'RegisterCheckOut';
exports.registerCheckOutRef = registerCheckOutRef;

exports.registerCheckOut = function registerCheckOut(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(registerCheckOutRef(dcInstance, inputVars));
}
;

const saveMonthlyReportArchiveRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'SaveMonthlyReportArchive', inputVars);
}
saveMonthlyReportArchiveRef.operationName = 'SaveMonthlyReportArchive';
exports.saveMonthlyReportArchiveRef = saveMonthlyReportArchiveRef;

exports.saveMonthlyReportArchive = function saveMonthlyReportArchive(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(saveMonthlyReportArchiveRef(dcInstance, inputVars));
}
;

const listEmployeesRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListEmployees');
}
listEmployeesRef.operationName = 'ListEmployees';
exports.listEmployeesRef = listEmployeesRef;

exports.listEmployees = function listEmployees(dcOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(listEmployeesRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const getMyEmployeeProfileRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetMyEmployeeProfile');
}
getMyEmployeeProfileRef.operationName = 'GetMyEmployeeProfile';
exports.getMyEmployeeProfileRef = getMyEmployeeProfileRef;

exports.getMyEmployeeProfile = function getMyEmployeeProfile(dcOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(getMyEmployeeProfileRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const getMyDeviceRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetMyDevice');
}
getMyDeviceRef.operationName = 'GetMyDevice';
exports.getMyDeviceRef = getMyDeviceRef;

exports.getMyDevice = function getMyDevice(dcOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(getMyDeviceRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const getMyAttendanceRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetMyAttendance');
}
getMyAttendanceRef.operationName = 'GetMyAttendance';
exports.getMyAttendanceRef = getMyAttendanceRef;

exports.getMyAttendance = function getMyAttendance(dcOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(getMyAttendanceRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listAttendanceByRangeRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListAttendanceByRange', inputVars);
}
listAttendanceByRangeRef.operationName = 'ListAttendanceByRange';
exports.listAttendanceByRangeRef = listAttendanceByRangeRef;

exports.listAttendanceByRange = function listAttendanceByRange(dcOrVars, varsOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(listAttendanceByRangeRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listAttendanceForEmployeeByRangeRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListAttendanceForEmployeeByRange', inputVars);
}
listAttendanceForEmployeeByRangeRef.operationName = 'ListAttendanceForEmployeeByRange';
exports.listAttendanceForEmployeeByRangeRef = listAttendanceForEmployeeByRangeRef;

exports.listAttendanceForEmployeeByRange = function listAttendanceForEmployeeByRange(dcOrVars, varsOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(listAttendanceForEmployeeByRangeRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const getMyVacationsRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetMyVacations');
}
getMyVacationsRef.operationName = 'GetMyVacations';
exports.getMyVacationsRef = getMyVacationsRef;

exports.getMyVacations = function getMyVacations(dcOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(getMyVacationsRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listVacationRequestsRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListVacationRequests');
}
listVacationRequestsRef.operationName = 'ListVacationRequests';
exports.listVacationRequestsRef = listVacationRequestsRef;

exports.listVacationRequests = function listVacationRequests(dcOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(listVacationRequestsRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listOfficialHolidaysForRangeRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListOfficialHolidaysForRange', inputVars);
}
listOfficialHolidaysForRangeRef.operationName = 'ListOfficialHolidaysForRange';
exports.listOfficialHolidaysForRangeRef = listOfficialHolidaysForRangeRef;

exports.listOfficialHolidaysForRange = function listOfficialHolidaysForRange(dcOrVars, varsOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(listOfficialHolidaysForRangeRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const getOfficialHolidayByIdRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetOfficialHolidayById', inputVars);
}
getOfficialHolidayByIdRef.operationName = 'GetOfficialHolidayById';
exports.getOfficialHolidayByIdRef = getOfficialHolidayByIdRef;

exports.getOfficialHolidayById = function getOfficialHolidayById(dcOrVars, varsOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(getOfficialHolidayByIdRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const getActiveWorkLocationRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetActiveWorkLocation');
}
getActiveWorkLocationRef.operationName = 'GetActiveWorkLocation';
exports.getActiveWorkLocationRef = getActiveWorkLocationRef;

exports.getActiveWorkLocation = function getActiveWorkLocation(dcOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(getActiveWorkLocationRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listWeeklyHolidayRulesRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListWeeklyHolidayRules');
}
listWeeklyHolidayRulesRef.operationName = 'ListWeeklyHolidayRules';
exports.listWeeklyHolidayRulesRef = listWeeklyHolidayRulesRef;

exports.listWeeklyHolidayRules = function listWeeklyHolidayRules(dcOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(listWeeklyHolidayRulesRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listModeratorAccessRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListModeratorAccess');
}
listModeratorAccessRef.operationName = 'ListModeratorAccess';
exports.listModeratorAccessRef = listModeratorAccessRef;

exports.listModeratorAccess = function listModeratorAccess(dcOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(listModeratorAccessRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listAdminLogsRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListAdminLogs');
}
listAdminLogsRef.operationName = 'ListAdminLogs';
exports.listAdminLogsRef = listAdminLogsRef;

exports.listAdminLogs = function listAdminLogs(dcOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(listAdminLogsRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listMonthlyReportsRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListMonthlyReports');
}
listMonthlyReportsRef.operationName = 'ListMonthlyReports';
exports.listMonthlyReportsRef = listMonthlyReportsRef;

exports.listMonthlyReports = function listMonthlyReports(dcOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrOptions, options, undefined,false, false);
  return executeQuery(listMonthlyReportsRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const getMonthlyReportRowsRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetMonthlyReportRows', inputVars);
}
getMonthlyReportRowsRef.operationName = 'GetMonthlyReportRows';
exports.getMonthlyReportRowsRef = getMonthlyReportRowsRef;

exports.getMonthlyReportRows = function getMonthlyReportRows(dcOrVars, varsOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(getMonthlyReportRowsRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;
