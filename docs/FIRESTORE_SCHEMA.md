# RU here? — Firestore schema reference

Project: attend-d21ae
Database: Cloud Firestore, default database
Status: empty-first; no sample employee, attendance, vacation, or official holiday records are seeded.
Passwords are held by Firebase Authentication, never by these Firestore documents.

## Collections

| Collection and ID | Required fields | Optional fields / notes |
| --- | --- | --- |
| employees/{employeeCode} | employeeCode: string matching five digits; fullName: string (2–120); email: string; department: string; isActive: boolean; deviceStatus: assigned, unassigned, unknown; createdAt, updatedAt: ISO strings. | firebaseUid: string or null. Profile UID and email link the record to Authentication. |
| employeeAccounts/{uid} | employeeCode: five-digit string; email: string; isActive: boolean; updatedAt: ISO string. | Document ID is the Firebase Authentication UID. Owner creates links. |
| devices/{uid} | firebaseUid, employeeCode, deviceKey, status ASSIGNED, lastSeenAt. | label and platform. Browser storage key identifies a browser installation, not a hardware ID. |
| attendances/{employeeCode_YYYY-MM-DD} | employeeFirebaseUid, employeeCode, employeeName, workDate (YYYY-MM-DD), checkInAt, checkOutAt, status, locationCheckStatus, createdAt, updatedAt. | check-in/out latitude and longitude; updatedByUid. Status is PRESENT, ABSENT, LATE, ON_LEAVE, OFFICIAL_HOLIDAY, or WEEKLY_HOLIDAY. Location status is INSIDE, OUTSIDE, or UNKNOWN. A completed present/late day requires both checkInAt and checkOutAt. |
| vacations/{auto-id} | employeeFirebaseUid, employeeCode, employeeName, vacationType, startDate, endDate, status, requestNote, createdByUid, createdAt, updatedAt. | totalWorkingDays, decisionNote, reviewedByUid, reviewedAt. Status PENDING, APPROVED, or REJECTED. |
| officialHolidays/{auto-id} | holidayName, holidayDate, category, announcementSource, sourceUrl, confirmationStatus, notes, createdByUid, createdAt, updatedAt. | Category NATIONAL, RELIGIOUS, GOVERNMENT, POSTPONED, ADMIN_SPECIAL, or WEEKLY. Confirmation CONFIRMED or PENDING. Dates must come from an official administrator/API source. |
| weeklyHolidayRules/{weekday} | weekday integer 0–6; label; isEnabled boolean; updatedAt; updatedByUid. | One document per configured day. No initial weekly rules are seeded. |
| workLocations/primary | locationName, latitude (−90..90), longitude (−180..180), radiusMeters exactly 600, isActive boolean, updatedByUid, updatedAt. | Only the manager can edit the workplace. |
| moderators/{uid} | firebaseUid, email, status ACTIVE or REVOKED, grantedByUid, grantedAt, updatedAt. | Owner-controlled permission record. |
| adminLogs/{auto-id} | actorUid, actorEmail, action, previousValue, newValue, employeeCode, employeeName, createdAt. | Append-only through the client rules. |
| monthlyReports/{YYYY-MM} | reportYear, reportMonth, generatedAt, generatedByUid, recordCount. | Metadata only; report rows are fetched from attendances and exported by the browser. |

## Indexes

firestore.indexes.json currently defines composite query indexes for:

- attendances by employeeCode and workDate descending.
- attendances by employeeFirebaseUid and workDate descending.
- vacations by employeeFirebaseUid and createdAt descending.
- weeklyHolidayRules by isEnabled and weekday.
- monthlyReports by reportYear and reportMonth descending.

Deploy indexes with firebase deploy --only firestore:indexes --project attend-d21ae.

## Access model

- Owner identity: Firebase Authentication email yusufgibrel3@gmail.com.
- Moderators: active documents in moderators/{uid}, granted/revoked by the owner.
- Employees: an active employeeAccounts/{uid} linked to employees/{five-digit-code}; document UID and email must match Authentication.
- Employees may read their own attendance, device, profile, and vacation data. They may only submit their own check-in/check-out and maintain their own pending vacation request.
- Employees cannot list all employees, read other employees’ attendance, edit attendance, or grant manager roles.
- All unspecified access is denied by firestore.rules.

## Attendance flow and the fix

The app uses a daily document ID of employee code plus Cairo-local YYYY-MM-DD. On check-in, it reads that document to prevent duplicate check-in, then creates a record. The deployed rules explicitly allow an active employee to check whether their daily document does not exist. If it exists, only its owner UID or a manager may read it. This fixes the first check-in permission denial without making existing attendance records public.

## Applying schema or rules changes

Firestore is a document database, not SQL; it has collections and documents rather than relational tables and DROP TABLE. Add a field in the type/service code and update the validator in firestore.rules before writing it. Run npm run build, then deploy rules and indexes. Back up data before destructive changes. Do not commit .env.local, passwords, or Firebase service-account credentials.
