# RU here? — Attendance and Leave Management

Arabic, RTL employee attendance frontend built with React, TypeScript and Vite. Firebase Authentication handles sign-in; Firebase SQL Connect exposes the application API over Cloud SQL for PostgreSQL. Cloud Functions handle trusted role changes and the monthly CSV report. No demo employees, attendance records, holidays, or login accounts are seeded.

## Run the frontend

```sh
npm install
npm run dev
```

The Firebase web configuration is read from `.env.local`. Copy `.env.example` and fill in the Firebase Web App values. SQL Connect defaults in this repo are service `attendance`, connector `attendance`, and region `us-central1`; change the three `VITE_DATACONNECT_*` variables if the Firebase service is created with different names. Restart Vite after changing environment variables.

## Firebase setup

1. In Firebase Console, open project `attend-d21ae` and enable **Authentication → Email/Password**. Create and verify `yusufgibrel3@gmail.com`; the backend grants owner access only to this verified email. No password is stored in source code.
2. Create a **Firebase SQL Connect** service using service ID `attendance`, region `us-central1`, PostgreSQL database `attend`, and Cloud SQL instance ID `attend-d21ae-db`. If you choose other IDs, update `dataconnect/dataconnect.yaml` and the matching Vite variables.
3. Ensure **Cloud Storage** is initialized for the Firebase project. Monthly reports are written to `monthly-reports/` and read by verified owners and moderators.
4. Install Firebase CLI, sign in to an account that has permission to administer `attend-d21ae`, and select the project:

   ```sh
   npm install -g firebase-tools
   firebase login
   firebase use attend-d21ae
   ```

5. Generate the browser and Cloud Functions SQL Connect SDKs, then review and apply the schema migration:

   ```sh
   firebase dataconnect:sdk:generate
   firebase dataconnect:sql:migrate
   ```

   Migration mode is `COMPATIBLE`: it keeps unrelated database objects and avoids dropping tables or columns. Review the SQL preview before accepting it. Back up production data before any schema change.

6. Install the Functions dependencies and deploy the SQL Connect service, role-management functions, report scheduler, and Storage rules:

   ```sh
   npm --prefix functions install
   firebase deploy --only dataconnect,functions,storage
   ```

   The monthly job runs at 06:00 Cairo time on the first day of each month and creates a downloadable CSV for the preceding month. Scheduled Cloud Functions and Cloud SQL require the billing and permissions shown by Firebase/Google Cloud for the selected project.

7. In Vercel, set the `VITE_FIREBASE_*` and `VITE_DATACONNECT_*` values for the same Firebase project, then redeploy. These are browser configuration values, not Admin credentials. Never put a service-account key or user password in Vite variables.

## Local Firebase emulators

To run with local Authentication, Functions, Storage, and the SQL Connect emulator, set these in `.env.local`:

```env
VITE_FIREBASE_EMULATOR=true
VITE_DATACONNECT_EMULATOR=true
```

Then run:

```sh
firebase emulators:start --only auth,dataconnect,functions,storage
npm run dev
```

Create local test accounts yourself in the Auth Emulator UI at `http://127.0.0.1:4000`. The local database starts empty and is persisted under `dataconnect/.dataconnect/pgliteData`.

## PostgreSQL schema

The source of truth is `dataconnect/schema/schema.gql`; SQL Connect manages PostgreSQL migrations from this file. The database starts empty.

| Table | Purpose |
| --- | --- |
| `employees` | Employee profile, unique 5-digit employee code, optional Firebase UID, department and active/device status. |
| `devices` | Device assignment and last-seen metadata. |
| `attendances` | One row per employee and Cairo work date, check-in/out timestamps and GPS readings, status and edit actor. An attendance day is complete only when both times exist. |
| `vacations` | Employee and request snapshots, date range, type, approval and decision notes. |
| `official_holidays` | Admin/API-supplied Egyptian holiday records; no dates are invented or preloaded. |
| `weekly_holiday_rules` | Seven weekday settings; starts empty until the owner configures weekly days. |
| `work_locations` | The manager-defined workplace coordinates; radius is fixed to exactly 600 m in SQL operations. |
| `moderator_access` | Moderator email, Firebase UID, grant status and granting owner. |
| `admin_logs` | Administrator action history, including old/new values for attendance edits and logged deletes. |
| `monthly_reports` | Generated CSV archive metadata and record counts. |

## Access and attendance rules

- The verified `yusufgibrel3@gmail.com` identity is the sole owner. Only the owner can grant or revoke moderators. Functions set custom claims after checking the Firebase Auth account and verified email.
- Moderators can manage employees, attendance, vacations, holidays, weekly days and work location. Employees receive only their own SQL Connect queries and have no manager navigation.
- Employee role claims include a 5-digit employee code. The owner email is recognized separately and does not use employee attendance access.
- `RegisterCheckIn` and `RegisterCheckOut` are transaction-backed SQL Connect mutations. PostgreSQL checks the active employee UID/code, work location, the exact 600 m radius, and check-in/out sequence. Client GPS status is only a user-interface preview; a browser cannot prove physical location against spoofing.
- An attendance day counts as present only when both check-in and check-out exist. Official holidays, weekly holidays and approved vacation dates are excluded from eligible absence days.

## Applying schema and data changes

- Change table definitions in `dataconnect/schema/schema.gql` and API operations in `dataconnect/connector/*.gql`.
- Regenerate both SDKs with `firebase dataconnect:sdk:generate`, review `firebase dataconnect:sql:migrate`, and deploy with `firebase deploy --only dataconnect`.
- Ordinary record create/update/delete actions use the generated SQL Connect SDK called by `src/services/api.ts`. Employee, vacation, and holiday deletion require confirmation and write audit entries; deleting an employee keeps attendance and vacation snapshots for history. Absence reports derive missing completed days from employees, configured workdays, confirmed holidays, and approved vacations without inserting invented attendance rows.
- `COMPATIBLE` schema mode will not remove unrelated database tables. If a table or column must be dropped, back up the database and review a deliberate migration in a separate change before applying it. Do not run broad `DROP` statements against production.

## Code map

- `src/pages/`, `src/components/`: Arabic responsive screens and UI.
- `src/services/api.ts`: typed frontend service contracts and DTO mapping.
- `src/services/sqlConnect.ts`: Firebase SQL Connect query/mutation execution.
- `src/services/firebase.ts`: Firebase app, Auth, Functions, Storage, and SQL Connect initialization.
- `dataconnect/schema/schema.gql`: PostgreSQL schema.
- `dataconnect/connector/queries.gql` and `mutations.gql`: server-side access rules and SQL operations.
- `functions/index.js`: verified role claims and scheduled monthly CSV generation.
- `storage.rules`: only verified owner/moderator claims can download monthly files.

## Build

```sh
npm run build
```
