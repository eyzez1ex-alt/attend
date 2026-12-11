CREATE TABLE employees (
    employee_code TEXT PRIMARY KEY
        CHECK (employee_code ~ '^[0-9]{5}$'),
    firebase_uid TEXT UNIQUE,
    full_name TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 120),
    email TEXT NOT NULL,
    department TEXT NOT NULL DEFAULT '',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    device_status TEXT NOT NULL DEFAULT 'unassigned'
        CHECK (device_status IN ('assigned', 'unassigned', 'unknown')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- يربط حساب Firebase Authentication بملف الموظف.
-- كلمات المرور تبقى في Firebase Authentication ولا تُخزّن هنا.
CREATE TABLE employee_accounts (
    firebase_uid TEXT PRIMARY KEY,
    employee_code TEXT NOT NULL UNIQUE
        REFERENCES employees(employee_code) ON DELETE RESTRICT,
    email TEXT NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE devices (
    firebase_uid TEXT PRIMARY KEY
        REFERENCES employee_accounts(firebase_uid) ON DELETE CASCADE,
    employee_code TEXT NOT NULL
        REFERENCES employees(employee_code) ON DELETE RESTRICT,
    device_key TEXT NOT NULL,
    label TEXT NOT NULL DEFAULT '',
    platform TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'ASSIGNED'
        CHECK (status IN ('ASSIGNED', 'UNASSIGNED')),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- صف واحد لكل موظف في كل يوم عمل.
CREATE TABLE attendances (
    employee_code TEXT NOT NULL
        REFERENCES employees(employee_code) ON DELETE RESTRICT,
    work_date DATE NOT NULL,
    employee_firebase_uid TEXT NOT NULL
        REFERENCES employee_accounts(firebase_uid) ON DELETE RESTRICT,
    employee_name TEXT NOT NULL,
    check_in_at TIMESTAMPTZ,
    check_out_at TIMESTAMPTZ,
    check_in_latitude DOUBLE PRECISION
        CHECK (check_in_latitude BETWEEN -90 AND 90),
    check_in_longitude DOUBLE PRECISION
        CHECK (check_in_longitude BETWEEN -180 AND 180),
    check_out_latitude DOUBLE PRECISION
        CHECK (check_out_latitude BETWEEN -90 AND 90),
    check_out_longitude DOUBLE PRECISION
        CHECK (check_out_longitude BETWEEN -180 AND 180),
    status TEXT NOT NULL
        CHECK (status IN (
            'PRESENT', 'ABSENT', 'LATE',
            'ON_LEAVE', 'OFFICIAL_HOLIDAY', 'WEEKLY_HOLIDAY'
        )),
    location_check_status TEXT NOT NULL
        CHECK (location_check_status IN ('INSIDE', 'OUTSIDE', 'UNKNOWN')),
    updated_by_uid TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (employee_code, work_date),
    CHECK (check_out_at IS NULL OR check_in_at IS NOT NULL),
    CHECK (check_out_at IS NULL OR check_out_at >= check_in_at)
);

CREATE INDEX attendances_by_uid_date
    ON attendances (employee_firebase_uid, work_date DESC);

CREATE TABLE vacations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_firebase_uid TEXT NOT NULL
        REFERENCES employee_accounts(firebase_uid) ON DELETE RESTRICT,
    employee_code TEXT NOT NULL
        REFERENCES employees(employee_code) ON DELETE RESTRICT,
    employee_name TEXT NOT NULL,
    vacation_type TEXT NOT NULL
        CHECK (vacation_type IN ('ANNUAL', 'SICK', 'EMERGENCY', 'UNPAID', 'OTHER')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_working_days INTEGER NOT NULL DEFAULT 0
        CHECK (total_working_days >= 0),
    status TEXT NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    request_note TEXT NOT NULL DEFAULT '',
    decision_note TEXT NOT NULL DEFAULT '',
    created_by_uid TEXT NOT NULL,
    reviewed_by_uid TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (end_date >= start_date)
);

CREATE INDEX vacations_by_employee_date
    ON vacations (employee_firebase_uid, created_at DESC);

CREATE TABLE official_holidays (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    holiday_name TEXT NOT NULL,
    holiday_date DATE NOT NULL,
    category TEXT NOT NULL
        CHECK (category IN (
            'NATIONAL', 'RELIGIOUS', 'GOVERNMENT',
            'POSTPONED', 'ADMIN_SPECIAL', 'WEEKLY'
        )),
    announcement_source TEXT NOT NULL DEFAULT '',
    source_url TEXT NOT NULL DEFAULT '',
    confirmation_status TEXT NOT NULL DEFAULT 'PENDING'
        CHECK (confirmation_status IN ('CONFIRMED', 'PENDING')),
    notes TEXT NOT NULL DEFAULT '',
    created_by_uid TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE weekly_holiday_rules (
    weekday SMALLINT PRIMARY KEY CHECK (weekday BETWEEN 0 AND 6),
    label TEXT NOT NULL,
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_by_uid TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- يُضاف صف الموقع بعد أن يحدد المدير إحداثيات مكان العمل.
CREATE TABLE work_locations (
    location_key TEXT PRIMARY KEY DEFAULT 'primary'
        CHECK (location_key = 'primary'),
    location_name TEXT NOT NULL,
    latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    radius_meters INTEGER NOT NULL DEFAULT 600 CHECK (radius_meters = 600),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_by_uid TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE moderators (
    firebase_uid TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL CHECK (status IN ('ACTIVE', 'REVOKED')),
    granted_by_uid TEXT NOT NULL,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- تُحفظ قيم الموظف كنصوص داخل سجل التدقيق للحفاظ على التاريخ حتى عند حذف ملفه.
CREATE TABLE admin_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_uid TEXT NOT NULL,
    actor_email TEXT NOT NULL,
    action TEXT NOT NULL,
    previous_value TEXT NOT NULL DEFAULT '',
    new_value TEXT NOT NULL DEFAULT '',
    employee_code TEXT NOT NULL DEFAULT '',
    employee_name TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- بيانات أرشيف التقرير فقط؛ التقرير نفسه يُنشأ من سجلات الحضور عند التنزيل.
CREATE TABLE monthly_reports (
    report_year INTEGER NOT NULL CHECK (report_year BETWEEN 2020 AND 2100),
    report_month SMALLINT NOT NULL CHECK (report_month BETWEEN 1 AND 12),
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    generated_by_uid TEXT NOT NULL,
    record_count INTEGER NOT NULL DEFAULT 0 CHECK (record_count >= 0),
    PRIMARY KEY (report_year, report_month)
);

-- الأيام المكتملة فقط تُحسب حضوراً.
CREATE VIEW completed_attendance_days AS
SELECT employee_code, work_date, employee_name, check_in_at, check_out_at, status
FROM attendances
WHERE status IN ('PRESENT', 'LATE')
  AND check_in_at IS NOT NULL
  AND check_out_at IS NOT NULL;