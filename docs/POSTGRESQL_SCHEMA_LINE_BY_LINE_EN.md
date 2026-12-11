# PostgreSQL attendance schema — line-by-line explanation

This is an explanatory copy of the SQL attachment. It is documentation only and has not been run or applied. Arabic SQL comments are translated to English in this display; SQL statements are unchanged. Blank lines are omitted because they are visual spacing only; source line numbers still match `POSTGRESQL_SCHEMA_SIMULATION.sql`.

| Source line | SQL | Explanation |
| ---: | --- | --- |
| 1 | `CREATE TABLE employees (` | Begins the `employees` table for employee profile and employment status. |
| 2 | `    employee_code TEXT PRIMARY KEY` | `employee_code` is declared as `TEXT`. Human-facing employee code; primary/FK constraints make it a stable unique employee key. Additional SQL constraints: primary key; next line enforces the five-digit format. |
| 3 | `        CHECK (employee_code ~ '^[0-9]{5}$'),` | CHECK constraint: accepts exactly five ASCII digits for an employee code. |
| 4 | `    firebase_uid TEXT UNIQUE,` | `firebase_uid` is declared as `TEXT`. Firebase Authentication UID used to associate this row with a signed-in account. Additional SQL constraints: unique constraint prevents duplicate values. |
| 5 | `    full_name TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 120),` | `full_name` is declared as `TEXT`. Required employee display name, restricted to 2–120 characters. Additional SQL constraints: required field. |
| 6 | `    email TEXT NOT NULL,` | `email` is declared as `TEXT`. Required email address for contacting or matching the account. Additional SQL constraints: required field. |
| 7 | `    department TEXT NOT NULL DEFAULT '',` | `department` is declared as `TEXT`. Employee department; defaults to an empty string when not supplied. Additional SQL constraints: required field; defaults to empty text. |
| 8 | `    is_active BOOLEAN NOT NULL DEFAULT TRUE,` | `is_active` is declared as `BOOLEAN`. Whether the linked employee/account remains active; defaults to true. Additional SQL constraints: required field; defaults to true. |
| 9 | `    device_status TEXT NOT NULL DEFAULT 'unassigned'` | `device_status` is declared as `TEXT`. Device assignment state, restricted to assigned, unassigned, or unknown. Additional SQL constraints: required field; defaults to unassigned. |
| 10 | `        CHECK (device_status IN ('assigned', 'unassigned', 'unknown')),` | CHECK constraint: device state must be one of the three listed lowercase values. |
| 11 | `    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),` | `created_at` is declared as `TIMESTAMPTZ`. Creation timestamp with time zone; defaults to the database's current time. Additional SQL constraints: required field; defaults to the current timestamp. |
| 12 | `    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()` | `updated_at` is declared as `TIMESTAMPTZ`. Last-update timestamp with time zone; defaults to now (an update trigger is not defined here). Additional SQL constraints: required field; defaults to the current timestamp. |
| 13 | `);` | Closes the current CREATE TABLE, CREATE VIEW, or index statement. |
| 15 | `-- Links a Firebase Authentication account to the employee profile.` | Comment: Links a Firebase Authentication account to the employee profile. |
| 16 | `-- Passwords stay in Firebase Authentication and are not stored here.` | Comment: Passwords stay in Firebase Authentication and are not stored here. |
| 17 | `CREATE TABLE employee_accounts (` | Begins the `employee_accounts` table for link between a Firebase Authentication identity and an employee profile. |
| 18 | `    firebase_uid TEXT PRIMARY KEY,` | `firebase_uid` is declared as `TEXT`. Firebase Authentication UID used to associate this row with a signed-in account. Additional SQL constraints: primary key, so each Authentication UID has at most one link/device/moderator row. |
| 19 | `    employee_code TEXT NOT NULL UNIQUE` | `employee_code` is declared as `TEXT`. Human-facing employee code; primary/FK constraints make it a stable unique employee key. Additional SQL constraints: unique constraint prevents duplicate values; required field. |
| 20 | `        REFERENCES employees(employee_code) ON DELETE RESTRICT,` | Foreign key to `employees(employee_code)`; deletion of a referenced parent is blocked. |
| 21 | `    email TEXT NOT NULL UNIQUE,` | `email` is declared as `TEXT`. Required email address for contacting or matching the account. Additional SQL constraints: unique constraint prevents duplicate values; required field. |
| 22 | `    is_active BOOLEAN NOT NULL DEFAULT TRUE,` | `is_active` is declared as `BOOLEAN`. Whether the linked employee/account remains active; defaults to true. Additional SQL constraints: required field; defaults to true. |
| 23 | `    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()` | `updated_at` is declared as `TIMESTAMPTZ`. Last-update timestamp with time zone; defaults to now (an update trigger is not defined here). Additional SQL constraints: required field; defaults to the current timestamp. |
| 24 | `);` | Closes the current CREATE TABLE, CREATE VIEW, or index statement. |
| 26 | `CREATE TABLE devices (` | Begins the `devices` table for first-login browser/device registration metadata. |
| 27 | `    firebase_uid TEXT PRIMARY KEY` | `firebase_uid` is declared as `TEXT`. Firebase Authentication UID used to associate this row with a signed-in account. Additional SQL constraints: primary key, so each Authentication UID has at most one link/device/moderator row. |
| 28 | `        REFERENCES employee_accounts(firebase_uid) ON DELETE CASCADE,` | Foreign key to `employee_accounts(firebase_uid)`; deleting the referenced parent also deletes this dependent row. |
| 29 | `    employee_code TEXT NOT NULL` | `employee_code` is declared as `TEXT`. Human-facing employee code; primary/FK constraints make it a stable unique employee key. Additional SQL constraints: required field. |
| 30 | `        REFERENCES employees(employee_code) ON DELETE RESTRICT,` | Foreign key to `employees(employee_code)`; deletion of a referenced parent is blocked. |
| 31 | `    device_key TEXT NOT NULL,` | `device_key` is declared as `TEXT`. Identifier for the registered browser installation; it is not hardware-backed identity proof. Additional SQL constraints: required field. |
| 32 | `    label TEXT NOT NULL DEFAULT '',` | `label` is declared as `TEXT`. Display label for the weekly-holiday rule or registered device. Additional SQL constraints: required field; defaults to empty text. |
| 33 | `    platform TEXT NOT NULL DEFAULT '',` | `platform` is declared as `TEXT`. Browser/device platform label recorded during registration. Additional SQL constraints: required field; defaults to empty text. |
| 34 | `    status TEXT NOT NULL DEFAULT 'ASSIGNED'` | `status` is declared as `TEXT`. Business status for attendance, vacation, device, or moderator access, depending on table context. Additional SQL constraints: required field; defaults to ASSIGNED. |
| 35 | `        CHECK (status IN ('ASSIGNED', 'UNASSIGNED')),` | CHECK constraint: only the explicitly enumerated status/category values are accepted. |
| 36 | `    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()` | `last_seen_at` is declared as `TIMESTAMPTZ`. Most recent device activity timestamp; defaults to now. Additional SQL constraints: required field; defaults to the current timestamp. |
| 37 | `);` | Closes the current CREATE TABLE, CREATE VIEW, or index statement. |
| 39 | `-- One row per employee for each workday.` | Comment: One row per employee for each workday. |
| 40 | `CREATE TABLE attendances (` | Begins the `attendances` table for one employee's attendance state for one work date. |
| 41 | `    employee_code TEXT NOT NULL` | `employee_code` is declared as `TEXT`. Human-facing employee code; primary/FK constraints make it a stable unique employee key. Additional SQL constraints: required field. |
| 42 | `        REFERENCES employees(employee_code) ON DELETE RESTRICT,` | Foreign key to `employees(employee_code)`; deletion of a referenced parent is blocked. |
| 43 | `    work_date DATE NOT NULL,` | `work_date` is declared as `DATE`. Local attendance date represented as a calendar date, without a time component. Additional SQL constraints: required field. |
| 44 | `    employee_firebase_uid TEXT NOT NULL` | `employee_firebase_uid` is declared as `TEXT`. Firebase UID associated with the attendance/vacation owner. Additional SQL constraints: required field. |
| 45 | `        REFERENCES employee_accounts(firebase_uid) ON DELETE RESTRICT,` | Foreign key to `employee_accounts(firebase_uid)`; deletion of a referenced parent is blocked. |
| 46 | `    employee_name TEXT NOT NULL,` | `employee_name` is declared as `TEXT`. Name snapshot stored with the record so historical displays do not depend on a later profile rename. Additional SQL constraints: required field. |
| 47 | `    check_in_at TIMESTAMPTZ,` | `check_in_at` is declared as `TIMESTAMPTZ`. Check-in instant; nullable until the employee checks in. |
| 48 | `    check_out_at TIMESTAMPTZ,` | `check_out_at` is declared as `TIMESTAMPTZ`. Check-out instant; nullable until the employee checks out. |
| 49 | `    check_in_latitude DOUBLE PRECISION` | `check_in_latitude` is declared as `DOUBLE PRECISION`. Latitude captured for check-in; the next line validates its geographic range. |
| 50 | `        CHECK (check_in_latitude BETWEEN -90 AND 90),` | CHECK constraint: latitude must stay between -90 and 90 degrees. |
| 51 | `    check_in_longitude DOUBLE PRECISION` | `check_in_longitude` is declared as `DOUBLE PRECISION`. Longitude captured for check-in; the next line validates its geographic range. |
| 52 | `        CHECK (check_in_longitude BETWEEN -180 AND 180),` | CHECK constraint: longitude must stay between -180 and 180 degrees. |
| 53 | `    check_out_latitude DOUBLE PRECISION` | `check_out_latitude` is declared as `DOUBLE PRECISION`. Latitude captured for check-out; the next line validates its geographic range. |
| 54 | `        CHECK (check_out_latitude BETWEEN -90 AND 90),` | CHECK constraint: latitude must stay between -90 and 90 degrees. |
| 55 | `    check_out_longitude DOUBLE PRECISION` | `check_out_longitude` is declared as `DOUBLE PRECISION`. Longitude captured for check-out; the next line validates its geographic range. |
| 56 | `        CHECK (check_out_longitude BETWEEN -180 AND 180),` | CHECK constraint: longitude must stay between -180 and 180 degrees. |
| 57 | `    status TEXT NOT NULL` | `status` is declared as `TEXT`. Business status for attendance, vacation, device, or moderator access, depending on table context. Additional SQL constraints: required field. |
| 58 | `        CHECK (status IN (` | CHECK constraint: only the explicitly enumerated status/category values are accepted. |
| 59 | `            'PRESENT', 'ABSENT', 'LATE',` | Adds one more allowed literal value to the immediately preceding CHECK list. |
| 60 | `            'ON_LEAVE', 'OFFICIAL_HOLIDAY', 'WEEKLY_HOLIDAY'` | Adds one more allowed literal value to the immediately preceding CHECK list. |
| 61 | `        )),` | Closes the enum-like CHECK list and its condition; a comma continues the table definition when present. |
| 62 | `    location_check_status TEXT NOT NULL` | `location_check_status` is declared as `TEXT`. Client-reported geofence result; this field alone is not trusted proof of location. Additional SQL constraints: required field. |
| 63 | `        CHECK (location_check_status IN ('INSIDE', 'OUTSIDE', 'UNKNOWN')),` | CHECK constraint: only the explicitly enumerated status/category values are accepted. |
| 64 | `    updated_by_uid TEXT,` | `updated_by_uid` is declared as `TEXT`. UID of the administrator who last changed the configuration/record, when applicable. |
| 65 | `    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),` | `created_at` is declared as `TIMESTAMPTZ`. Creation timestamp with time zone; defaults to the database's current time. Additional SQL constraints: required field; defaults to the current timestamp. |
| 66 | `    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),` | `updated_at` is declared as `TIMESTAMPTZ`. Last-update timestamp with time zone; defaults to now (an update trigger is not defined here). Additional SQL constraints: required field; defaults to the current timestamp. |
| 67 | `    PRIMARY KEY (employee_code, work_date),` | Declares a composite primary key: one employee can have at most one attendance row per work date. |
| 68 | `    CHECK (check_out_at IS NULL OR check_in_at IS NOT NULL),` | CHECK constraint: a checkout cannot be recorded unless a check-in exists. |
| 69 | `    CHECK (check_out_at IS NULL OR check_out_at >= check_in_at)` | CHECK constraint: checkout time cannot precede check-in time. |
| 70 | `);` | Closes the current CREATE TABLE, CREATE VIEW, or index statement. |
| 72 | `CREATE INDEX attendances_by_uid_date` | Creates the named lookup index `attendances_by_uid_date` to speed up the following query pattern. |
| 73 | `    ON attendances (employee_firebase_uid, work_date DESC);` | Builds the index on `attendances` using `employee_firebase_uid, work_date DESC` (date descending when marked DESC). |
| 75 | `CREATE TABLE vacations (` | Begins the `vacations` table for employee vacation requests and manager decisions. |
| 76 | `    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),` | `id` is declared as `UUID`. Generated UUID primary key, avoiding a user-chosen sequential identifier. Additional SQL constraints: primary key, so this generated UUID uniquely identifies the row; generates a UUID automatically. |
| 77 | `    employee_firebase_uid TEXT NOT NULL` | `employee_firebase_uid` is declared as `TEXT`. Firebase UID associated with the attendance/vacation owner. Additional SQL constraints: required field. |
| 78 | `        REFERENCES employee_accounts(firebase_uid) ON DELETE RESTRICT,` | Foreign key to `employee_accounts(firebase_uid)`; deletion of a referenced parent is blocked. |
| 79 | `    employee_code TEXT NOT NULL` | `employee_code` is declared as `TEXT`. Human-facing employee code; primary/FK constraints make it a stable unique employee key. Additional SQL constraints: required field. |
| 80 | `        REFERENCES employees(employee_code) ON DELETE RESTRICT,` | Foreign key to `employees(employee_code)`; deletion of a referenced parent is blocked. |
| 81 | `    employee_name TEXT NOT NULL,` | `employee_name` is declared as `TEXT`. Name snapshot stored with the record so historical displays do not depend on a later profile rename. Additional SQL constraints: required field. |
| 82 | `    vacation_type TEXT NOT NULL` | `vacation_type` is declared as `TEXT`. Requested leave category, limited to the listed enum-like values. Additional SQL constraints: required field. |
| 83 | `        CHECK (vacation_type IN ('ANNUAL', 'SICK', 'EMERGENCY', 'UNPAID', 'OTHER')),` | CHECK constraint: vacation type must be one of the listed categories. |
| 84 | `    start_date DATE NOT NULL,` | `start_date` is declared as `DATE`. First date included in the vacation request. Additional SQL constraints: required field. |
| 85 | `    end_date DATE NOT NULL,` | `end_date` is declared as `DATE`. Last date included in the vacation request; a later CHECK rejects an end before the start. Additional SQL constraints: required field. |
| 86 | `    total_working_days INTEGER NOT NULL DEFAULT 0` | `total_working_days` is declared as `INTEGER`. Count of eligible workdays in the requested period; calculated by application logic, defaulting to zero. Additional SQL constraints: required field; defaults to zero. |
| 87 | `        CHECK (total_working_days >= 0),` | CHECK constraint: this count cannot be negative. |
| 88 | `    status TEXT NOT NULL DEFAULT 'PENDING'` | `status` is declared as `TEXT`. Business status for attendance, vacation, device, or moderator access, depending on table context. Additional SQL constraints: required field; defaults to PENDING. |
| 89 | `        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),` | CHECK constraint: only the explicitly enumerated status/category values are accepted. |
| 90 | `    request_note TEXT NOT NULL DEFAULT '',` | `request_note` is declared as `TEXT`. Employee's request note; defaults to empty text. Additional SQL constraints: required field; defaults to empty text. |
| 91 | `    decision_note TEXT NOT NULL DEFAULT '',` | `decision_note` is declared as `TEXT`. Manager's approval/rejection note; defaults to empty text. Additional SQL constraints: required field; defaults to empty text. |
| 92 | `    created_by_uid TEXT NOT NULL,` | `created_by_uid` is declared as `TEXT`. UID of the account that created the request/configuration row. Additional SQL constraints: required field. |
| 93 | `    reviewed_by_uid TEXT,` | `reviewed_by_uid` is declared as `TEXT`. UID of the manager who reviewed the request; nullable before review. |
| 94 | `    reviewed_at TIMESTAMPTZ,` | `reviewed_at` is declared as `TIMESTAMPTZ`. Review timestamp; nullable until a decision is made. |
| 95 | `    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),` | `created_at` is declared as `TIMESTAMPTZ`. Creation timestamp with time zone; defaults to the database's current time. Additional SQL constraints: required field; defaults to the current timestamp. |
| 96 | `    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),` | `updated_at` is declared as `TIMESTAMPTZ`. Last-update timestamp with time zone; defaults to now (an update trigger is not defined here). Additional SQL constraints: required field; defaults to the current timestamp. |
| 97 | `    CHECK (end_date >= start_date)` | CHECK constraint: the vacation end date must be on or after its start date. |
| 98 | `);` | Closes the current CREATE TABLE, CREATE VIEW, or index statement. |
| 100 | `CREATE INDEX vacations_by_employee_date` | Creates the named lookup index `vacations_by_employee_date` to speed up the following query pattern. |
| 101 | `    ON vacations (employee_firebase_uid, created_at DESC);` | Builds the index on `vacations` using `employee_firebase_uid, created_at DESC` (date descending when marked DESC). |
| 103 | `CREATE TABLE official_holidays (` | Begins the `official_holidays` table for official or administrator-managed holiday dates and source details. |
| 104 | `    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),` | `id` is declared as `UUID`. Generated UUID primary key, avoiding a user-chosen sequential identifier. Additional SQL constraints: primary key, so this generated UUID uniquely identifies the row; generates a UUID automatically. |
| 105 | `    holiday_name TEXT NOT NULL,` | `holiday_name` is declared as `TEXT`. Required human-readable holiday name. Additional SQL constraints: required field. |
| 106 | `    holiday_date DATE NOT NULL,` | `holiday_date` is declared as `DATE`. Date the holiday applies to; dates are supplied by an official source or administrator. Additional SQL constraints: required field. |
| 107 | `    category TEXT NOT NULL` | `category` is declared as `TEXT`. Holiday classification, limited to the listed category values. Additional SQL constraints: required field. |
| 108 | `        CHECK (category IN (` | CHECK constraint: validates the condition shown in the SQL expression. |
| 109 | `            'NATIONAL', 'RELIGIOUS', 'GOVERNMENT',` | Adds one more allowed literal value to the immediately preceding CHECK list. |
| 110 | `            'POSTPONED', 'ADMIN_SPECIAL', 'WEEKLY'` | Adds one more allowed literal value to the immediately preceding CHECK list. |
| 111 | `        )),` | Closes the enum-like CHECK list and its condition; a comma continues the table definition when present. |
| 112 | `    announcement_source TEXT NOT NULL DEFAULT '',` | `announcement_source` is declared as `TEXT`. Name or description of the official announcement source. Additional SQL constraints: required field; defaults to empty text. |
| 113 | `    source_url TEXT NOT NULL DEFAULT '',` | `source_url` is declared as `TEXT`. URL that can link to the announcement or source record. Additional SQL constraints: required field; defaults to empty text. |
| 114 | `    confirmation_status TEXT NOT NULL DEFAULT 'PENDING'` | `confirmation_status` is declared as `TEXT`. Whether the holiday is confirmed or still pending verification. Additional SQL constraints: required field; defaults to PENDING. |
| 115 | `        CHECK (confirmation_status IN ('CONFIRMED', 'PENDING')),` | CHECK constraint: only the explicitly enumerated status/category values are accepted. |
| 116 | `    notes TEXT NOT NULL DEFAULT '',` | `notes` is declared as `TEXT`. Additional administrator context; defaults to empty text. Additional SQL constraints: required field; defaults to empty text. |
| 117 | `    created_by_uid TEXT NOT NULL,` | `created_by_uid` is declared as `TEXT`. UID of the account that created the request/configuration row. Additional SQL constraints: required field. |
| 118 | `    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),` | `created_at` is declared as `TIMESTAMPTZ`. Creation timestamp with time zone; defaults to the database's current time. Additional SQL constraints: required field; defaults to the current timestamp. |
| 119 | `    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()` | `updated_at` is declared as `TIMESTAMPTZ`. Last-update timestamp with time zone; defaults to now (an update trigger is not defined here). Additional SQL constraints: required field; defaults to the current timestamp. |
| 120 | `);` | Closes the current CREATE TABLE, CREATE VIEW, or index statement. |
| 122 | `CREATE TABLE weekly_holiday_rules (` | Begins the `weekly_holiday_rules` table for configured non-working weekdays. |
| 123 | `    weekday SMALLINT PRIMARY KEY CHECK (weekday BETWEEN 0 AND 6),` | `weekday` is declared as `SMALLINT`. Weekday number from 0 through 6; the exact mapping is an application convention. Additional SQL constraints: validated by the inline CHECK condition. |
| 124 | `    label TEXT NOT NULL,` | `label` is declared as `TEXT`. Display label for the weekly-holiday rule or registered device. Additional SQL constraints: required field. |
| 125 | `    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,` | `is_enabled` is declared as `BOOLEAN`. Whether this weekly-holiday rule is active; defaults to true. Additional SQL constraints: required field; defaults to true. |
| 126 | `    updated_by_uid TEXT NOT NULL,` | `updated_by_uid` is declared as `TEXT`. UID of the administrator who last changed the configuration/record, when applicable. Additional SQL constraints: required field. |
| 127 | `    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()` | `updated_at` is declared as `TIMESTAMPTZ`. Last-update timestamp with time zone; defaults to now (an update trigger is not defined here). Additional SQL constraints: required field; defaults to the current timestamp. |
| 128 | `);` | Closes the current CREATE TABLE, CREATE VIEW, or index statement. |
| 130 | `-- Insert the workplace row after an administrator selects its coordinates.` | Comment: Insert the workplace row after an administrator selects its coordinates. |
| 131 | `CREATE TABLE work_locations (` | Begins the `work_locations` table for the configured workplace and its geofence settings. |
| 132 | `    location_key TEXT PRIMARY KEY DEFAULT 'primary'` | `location_key` is declared as `TEXT`. Identifier constrained to the single primary workplace row. Additional SQL constraints: defaults to primary. |
| 133 | `        CHECK (location_key = 'primary'),` | CHECK constraint: only the `primary` workplace key is permitted. |
| 134 | `    location_name TEXT NOT NULL,` | `location_name` is declared as `TEXT`. Required workplace display name. Additional SQL constraints: required field. |
| 135 | `    latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),` | `latitude` is declared as `DOUBLE PRECISION`. Required workplace latitude in the valid range from -90 to 90 degrees. Additional SQL constraints: required field; validated by the inline CHECK condition. |
| 136 | `    longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),` | `longitude` is declared as `DOUBLE PRECISION`. Required workplace longitude in the valid range from -180 to 180 degrees. Additional SQL constraints: required field; validated by the inline CHECK condition. |
| 137 | `    radius_meters INTEGER NOT NULL DEFAULT 600 CHECK (radius_meters = 600),` | `radius_meters` is declared as `INTEGER`. Geofence radius; default and CHECK both lock it to exactly 600 metres. Additional SQL constraints: required field; fixed at exactly 600 m by its CHECK constraint; validated by the inline CHECK condition. |
| 138 | `    is_active BOOLEAN NOT NULL DEFAULT TRUE,` | `is_active` is declared as `BOOLEAN`. Whether the linked employee/account remains active; defaults to true. Additional SQL constraints: required field; defaults to true. |
| 139 | `    updated_by_uid TEXT NOT NULL,` | `updated_by_uid` is declared as `TEXT`. UID of the administrator who last changed the configuration/record, when applicable. Additional SQL constraints: required field. |
| 140 | `    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()` | `updated_at` is declared as `TIMESTAMPTZ`. Last-update timestamp with time zone; defaults to now (an update trigger is not defined here). Additional SQL constraints: required field; defaults to the current timestamp. |
| 141 | `);` | Closes the current CREATE TABLE, CREATE VIEW, or index statement. |
| 143 | `CREATE TABLE moderators (` | Begins the `moderators` table for owner-granted manager access. |
| 144 | `    firebase_uid TEXT PRIMARY KEY,` | `firebase_uid` is declared as `TEXT`. Firebase Authentication UID used to associate this row with a signed-in account. Additional SQL constraints: primary key, so each Authentication UID has at most one link/device/moderator row. |
| 145 | `    email TEXT NOT NULL UNIQUE,` | `email` is declared as `TEXT`. Required email address for contacting or matching the account. Additional SQL constraints: unique constraint prevents duplicate values; required field. |
| 146 | `    status TEXT NOT NULL CHECK (status IN ('ACTIVE', 'REVOKED')),` | Finishes the permitted-value list and CHECK constraint; the comma continues the table definition. |
| 147 | `    granted_by_uid TEXT NOT NULL,` | `granted_by_uid` is declared as `TEXT`. UID of the owner/administrator who granted moderator access. Additional SQL constraints: required field. |
| 148 | `    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),` | `granted_at` is declared as `TIMESTAMPTZ`. Time at which moderator access was granted; defaults to now. Additional SQL constraints: required field; defaults to the current timestamp. |
| 149 | `    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()` | `updated_at` is declared as `TIMESTAMPTZ`. Last-update timestamp with time zone; defaults to now (an update trigger is not defined here). Additional SQL constraints: required field; defaults to the current timestamp. |
| 150 | `);` | Closes the current CREATE TABLE, CREATE VIEW, or index statement. |
| 152 | `-- Employee values are kept as text snapshots so audit history can remain after profile deletion.` | Comment: Employee values are kept as text snapshots so audit history can remain after profile deletion. |
| 153 | `CREATE TABLE admin_logs (` | Begins the `admin_logs` table for administrator action history. |
| 154 | `    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),` | `id` is declared as `UUID`. Generated UUID primary key, avoiding a user-chosen sequential identifier. Additional SQL constraints: primary key, so this generated UUID uniquely identifies the row; generates a UUID automatically. |
| 155 | `    actor_uid TEXT NOT NULL,` | `actor_uid` is declared as `TEXT`. UID of the administrator who performed the logged action. Additional SQL constraints: required field. |
| 156 | `    actor_email TEXT NOT NULL,` | `actor_email` is declared as `TEXT`. Email snapshot of the administrator who performed the logged action. Additional SQL constraints: required field. |
| 157 | `    action TEXT NOT NULL,` | `action` is declared as `TEXT`. Action name describing what the administrator changed. Additional SQL constraints: required field. |
| 158 | `    previous_value TEXT NOT NULL DEFAULT '',` | `previous_value` is declared as `TEXT`. Text snapshot of the prior value; defaults to empty text. Additional SQL constraints: required field; defaults to empty text. |
| 159 | `    new_value TEXT NOT NULL DEFAULT '',` | `new_value` is declared as `TEXT`. Text snapshot of the new value; defaults to empty text. Additional SQL constraints: required field; defaults to empty text. |
| 160 | `    employee_code TEXT NOT NULL DEFAULT '',` | `employee_code` is declared as `TEXT`. Human-facing employee code; primary/FK constraints make it a stable unique employee key. Additional SQL constraints: required field; defaults to empty text. |
| 161 | `    employee_name TEXT NOT NULL DEFAULT '',` | `employee_name` is declared as `TEXT`. Name snapshot stored with the record so historical displays do not depend on a later profile rename. Additional SQL constraints: required field; defaults to empty text. |
| 162 | `    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()` | `created_at` is declared as `TIMESTAMPTZ`. Creation timestamp with time zone; defaults to the database's current time. Additional SQL constraints: required field; defaults to the current timestamp. |
| 163 | `);` | Closes the current CREATE TABLE, CREATE VIEW, or index statement. |
| 165 | `-- Stores report archive metadata only; the report itself is generated from attendance rows when downloaded.` | Comment: Stores report archive metadata only; the report itself is generated from attendance rows when downloaded. |
| 166 | `CREATE TABLE monthly_reports (` | Begins the `monthly_reports` table for metadata describing a generated monthly report. |
| 167 | `    report_year INTEGER NOT NULL CHECK (report_year BETWEEN 2020 AND 2100),` | `report_year` is declared as `INTEGER`. Report year, restricted to the supported range 2020–2100. Additional SQL constraints: required field; validated by the inline CHECK condition. |
| 168 | `    report_month SMALLINT NOT NULL CHECK (report_month BETWEEN 1 AND 12),` | `report_month` is declared as `SMALLINT`. Calendar month number from 1 through 12. Additional SQL constraints: required field; validated by the inline CHECK condition. |
| 169 | `    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),` | `generated_at` is declared as `TIMESTAMPTZ`. Report generation time with time zone; defaults to the current time. Additional SQL constraints: required field; defaults to the current timestamp. |
| 170 | `    generated_by_uid TEXT NOT NULL,` | `generated_by_uid` is declared as `TEXT`. UID of the account that generated the report. Additional SQL constraints: required field. |
| 171 | `    record_count INTEGER NOT NULL DEFAULT 0 CHECK (record_count >= 0),` | `record_count` is declared as `INTEGER`. Number of source rows represented by the report; cannot be negative. Additional SQL constraints: required field; defaults to zero; validated by the inline CHECK condition. |
| 172 | `    PRIMARY KEY (report_year, report_month)` | Declares a composite primary key: at most one archive row is allowed for each year/month pair. |
| 173 | `);` | Closes the current CREATE TABLE, CREATE VIEW, or index statement. |
| 175 | `-- Only completed days count as attendance.` | Comment: Only completed days count as attendance. |
| 176 | `CREATE VIEW completed_attendance_days AS` | Defines the read-only derived view `completed_attendance_days` for completed attendance days. |
| 177 | `SELECT employee_code, work_date, employee_name, check_in_at, check_out_at, status` | Lists the columns returned by this view/query; it does not copy data into another table. |
| 178 | `FROM attendances` | Reads source rows from `attendances`. |
| 179 | `WHERE status IN ('PRESENT', 'LATE')` | Starts the filter condition for which rows the view exposes. |
| 180 | `  AND check_in_at IS NOT NULL` | Also requires a non-null check-in timestamp, so a check-out alone is not enough. |
| 181 | `  AND check_out_at IS NOT NULL;` | Also requires a non-null check-out timestamp; both punches are needed for a complete day. |

## Important implementation boundary

The running application currently uses Firebase Authentication and Cloud Firestore. This PostgreSQL DDL is a proposed relational model only. Firebase SQL Connect expects a GraphQL `.gql` application schema and connector operations; deployment tooling derives and migrates the PostgreSQL schema. Do not paste this raw SQL into the Firebase schema generator, and do not execute it against the live project without a reviewed migration plan.

This script contains `CREATE TABLE`, `CREATE INDEX`, and `CREATE VIEW` statements only. It contains no `DROP TABLE`, `DELETE`, `INSERT`, or `UPDATE` statements.
