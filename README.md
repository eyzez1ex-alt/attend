# RU here? — Attendance and Leave Management

Arabic RTL employee attendance frontend built with React, TypeScript and Vite. Firebase Authentication handles sign-in and Cloud Firestore stores application records. It starts with no employees, attendance, holidays, or vacations.

## Run locally

```sh
npm install
npm run dev
```

Create `.env.local` from `.env.example` and fill in the Firebase Web App values for project `attend-d21ae`. Restart Vite after changing environment variables. Browser Firebase config is public app configuration; never add service-account credentials or passwords to Vite variables.

## Firebase setup and deployment

1. In Firebase Console, enable **Authentication → Email/Password**. The owner identity is `yusufgibrel3@gmail.com`; the owner must sign in using the existing Firebase Authentication account. Its password is never stored in this repository.
2. A Standard Cloud Firestore database named `(default)` is configured in `europe-west3`. Its access starts denied until the rules below are deployed.
3. Install Firebase CLI, sign in to the account that owns `attend-d21ae`, and select the project:

   ```sh
   npm install -g firebase-tools
   firebase login
   firebase use attend-d21ae
   ```

4. Deploy Firestore Security Rules and indexes:

   ```sh
   firebase deploy --only firestore:rules,firestore:indexes
   ```

5. In Vercel, confirm that the `VITE_FIREBASE_*` environment variables reference the same Firebase project, then redeploy the `main` branch.

No SQL Connect, Cloud SQL, Cloud Functions, Cloud Storage, paid scheduler, or server credentials are required for this frontend.

## Firestore collections

| Collection | Document ID | Contents |
| --- | --- | --- |
| `employees` | Five-digit employee code | Name, email, Firebase UID, department, active/device status. |
| `employeeAccounts` | Firebase Auth UID | Protected role link: employee code, email, active flag. |
| `devices` | Firebase Auth UID | Browser installation ID and detected OS/browser label. This is not a hardware identity. |
| `attendances` | `<employee-code>_<YYYY-MM-DD>` | Employee snapshot, work date, check-in/out, claimed GPS coordinates/status and edit actor. A day counts only with both times. |
| `vacations` | Firestore auto ID | Employee snapshot, type, date range, request/decision notes and approval status. |
| `officialHolidays` | Firestore auto ID | Name/date/category, official source, confirmation status and notes. No dates are prefilled. |
| `weeklyHolidayRules` | Weekday number `0`–`6` | Configured weekly days off; initially empty. |
| `workLocations` | `primary` | Admin-selected coordinates, active status and a fixed **600 m** radius. |
| `moderators` | Firebase Auth UID | Email, active/revoked status and owner grant metadata. |
| `adminLogs` | Firestore auto ID | Admin actions and old/new summaries. |
| `monthlyReports` | `YYYY-MM` | Month, generation time, manager UID, and row count. CSV is generated in the browser when downloaded. |

## Account setup

- Create an employee's email/password account in Firebase Authentication. Copy its UID, then have the system owner add the employee profile with the same email, UID, and five-digit employee code. Email verification is not required; only an active owner-provisioned employee link can enter the employee area.
- The employee signs in with email, password, and that five-digit code. First sign-in records a browser installation ID. An administrator must reset the device before a different browser/device can register.
- Only `yusufgibrel3@gmail.com` can grant or revoke moderator roles. Moderator documents are writable by that owner only; employees cannot open manager routes or access other employee records.

## Security and free-tier limits

`firestore.rules` defaults to denying access unless a signed-in account has the matching owner, moderator, or employee role. Rules validate field sets/types, keep employee reads scoped to their own UID, restrict employee attendance writes to their own check-in/check-out, and fix the geofence radius at exactly 600 m. `firestore.indexes.json` declares the compound date and report indexes used by the app.

The app computes its 600 m geofence in the browser and stores the submitted coordinates. A user can tamper with browser code or GPS. Without a trusted server validation service, this is a convenience check, not proof of physical presence. Do not use it as a high-assurance payroll/security control.

The Firebase Spark no-cost quota is limited (currently 1 GiB storage, 50,000 document reads/day, 20,000 writes/day and 20,000 deletes/day for the first Firestore database). Excess usage can stop Firestore access until quotas reset; check the current Firebase pricing page before operating at scale. A fully automatic monthly job/email needs a trusted scheduled backend, which is not included on Spark. On Spark a manager generates the monthly CSV/PDF from the Reports page; the archive stores report metadata and can regenerate the file when requested.

## Changing the database

- Record fields and all Firestore reads/writes live in `src/services/firestore.ts`; app-facing types and role/login mapping live in `src/services/api.ts` and `src/types/index.ts`.
- Rules are in `firestore.rules`; indexes are in `firestore.indexes.json`. Edit these files, run `npm run build`, then apply with `firebase deploy --only firestore:rules,firestore:indexes`.
- Create/edit/delete actions in the UI write Firestore documents directly. Employee, vacation and holiday deletion have confirmation dialogs. Data is permanently deleted when a delete action is confirmed; Firestore does not have SQL `DROP TABLE`. Back up/export important data before destructive changes.
- Use the Firebase Console **Firestore Database → Data** view to inspect collections. Do not add invented employee, attendance, or holiday rows to production.

## Code map

- `src/pages/`, `src/components/`: responsive Arabic interface, admin/employee routes and forms.
- `src/services/api.ts`: typed app contracts, authentication/role resolution and DTO mapping.
- `src/services/firestore.ts`: Firestore reads/writes and frontend attendance/location operations.
- `src/services/firebase.ts`: Firebase App, Authentication and Firestore initialization.
- `firestore.rules`, `firestore.indexes.json`: access controls and query indexes.

## Build

```sh
npm run build
```
