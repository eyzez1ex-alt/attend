from pathlib import Path
from xml.sax.saxutils import escape

from pypdf import PdfReader, PdfWriter
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import Image, KeepTogether, LongTable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
ASSETS = DOCS / "assets"
BASE_PDF = DOCS / "RU_Here_Project_Report_EN_CORE.pdf"
SQL_PATH = DOCS / "POSTGRESQL_SCHEMA_SIMULATION.sql"
OUT_PDF = DOCS / "RU_Here_Complete_Project_Report_EN.pdf"
OUT_ANNOTATIONS = DOCS / "POSTGRESQL_SCHEMA_LINE_BY_LINE_EN.md"
PHOTO_PDF = DOCS / "_photo_references_tmp.pdf"
SQL_PDF = DOCS / "_sql_appendix_tmp.pdf"

PHOTO_SOURCES = [
    {
        "path": ASSETS / "team-collaboration.jpg",
        "title": "Team collaboration",
        "credit": "Photo by Vitaly Gariev",
        "url": "https://unsplash.com/photos/two-colleagues-collaborating-on-a-laptop-in-an-office-1zHJk06hAqw",
        "alt": "Two colleagues reviewing documents and collaborating around a laptop.",
    },
    {
        "path": ASSETS / "smartphone-navigation.jpg",
        "title": "Mobile location context",
        "credit": "Photo by Hendrik Morkel",
        "url": "https://unsplash.com/photos/a-person-holding-a-cell-phone-with-a-map-on-it-tNANHHxTdQY",
        "alt": "A smartphone displaying a map during outdoor navigation.",
    },
]

TABLE_PURPOSE = {
    "employees": "employee profile and employment status",
    "employee_accounts": "link between a Firebase Authentication identity and an employee profile",
    "devices": "first-login browser/device registration metadata",
    "attendances": "one employee's attendance state for one work date",
    "vacations": "employee vacation requests and manager decisions",
    "official_holidays": "official or administrator-managed holiday dates and source details",
    "weekly_holiday_rules": "configured non-working weekdays",
    "work_locations": "the configured workplace and its geofence settings",
    "moderators": "owner-granted manager access",
    "admin_logs": "administrator action history",
    "monthly_reports": "metadata describing a generated monthly report",
}

SQL_COMMENT_TRANSLATION = {
    "يربط حساب Firebase Authentication بملف الموظف.": "Links a Firebase Authentication account to the employee profile.",
    "كلمات المرور تبقى في Firebase Authentication ولا تُخزّن هنا.": "Passwords stay in Firebase Authentication and are not stored here.",
    "صف واحد لكل موظف في كل يوم عمل.": "One row per employee for each workday.",
    "يُضاف صف الموقع بعد أن يحدد المدير إحداثيات مكان العمل.": "Insert the workplace row after an administrator selects its coordinates.",
    "تُحفظ قيم الموظف كنصوص داخل سجل التدقيق للحفاظ على التاريخ حتى عند حذف ملفه.": "Employee values are kept as text snapshots so audit history can remain after profile deletion.",
    "بيانات أرشيف التقرير فقط؛ التقرير نفسه يُنشأ من سجلات الحضور عند التنزيل.": "Stores report archive metadata only; the report itself is generated from attendance rows when downloaded.",
    "الأيام المكتملة فقط تُحسب حضوراً.": "Only completed days count as attendance.",
}

FIELD_NOTES = {
    "employee_code": "Human-facing employee code; primary/FK constraints make it a stable unique employee key.",
    "firebase_uid": "Firebase Authentication UID used to associate this row with a signed-in account.",
    "full_name": "Required employee display name, restricted to 2–120 characters.",
    "email": "Required email address for contacting or matching the account.",
    "department": "Employee department; defaults to an empty string when not supplied.",
    "is_active": "Whether the linked employee/account remains active; defaults to true.",
    "device_status": "Device assignment state, restricted to assigned, unassigned, or unknown.",
    "created_at": "Creation timestamp with time zone; defaults to the database's current time.",
    "updated_at": "Last-update timestamp with time zone; defaults to now (an update trigger is not defined here).",
    "employee_name": "Name snapshot stored with the record so historical displays do not depend on a later profile rename.",
    "work_date": "Local attendance date represented as a calendar date, without a time component.",
    "employee_firebase_uid": "Firebase UID associated with the attendance/vacation owner.",
    "check_in_at": "Check-in instant; nullable until the employee checks in.",
    "check_out_at": "Check-out instant; nullable until the employee checks out.",
    "check_in_latitude": "Latitude captured for check-in; the next line validates its geographic range.",
    "check_in_longitude": "Longitude captured for check-in; the next line validates its geographic range.",
    "check_out_latitude": "Latitude captured for check-out; the next line validates its geographic range.",
    "check_out_longitude": "Longitude captured for check-out; the next line validates its geographic range.",
    "status": "Business status for attendance, vacation, device, or moderator access, depending on table context.",
    "location_check_status": "Client-reported geofence result; this field alone is not trusted proof of location.",
    "updated_by_uid": "UID of the administrator who last changed the configuration/record, when applicable.",
    "id": "Generated UUID primary key, avoiding a user-chosen sequential identifier.",
    "vacation_type": "Requested leave category, limited to the listed enum-like values.",
    "start_date": "First date included in the vacation request.",
    "end_date": "Last date included in the vacation request; a later CHECK rejects an end before the start.",
    "total_working_days": "Count of eligible workdays in the requested period; calculated by application logic, defaulting to zero.",
    "request_note": "Employee's request note; defaults to empty text.",
    "decision_note": "Manager's approval/rejection note; defaults to empty text.",
    "created_by_uid": "UID of the account that created the request/configuration row.",
    "reviewed_by_uid": "UID of the manager who reviewed the request; nullable before review.",
    "reviewed_at": "Review timestamp; nullable until a decision is made.",
    "holiday_name": "Required human-readable holiday name.",
    "holiday_date": "Date the holiday applies to; dates are supplied by an official source or administrator.",
    "category": "Holiday classification, limited to the listed category values.",
    "announcement_source": "Name or description of the official announcement source.",
    "source_url": "URL that can link to the announcement or source record.",
    "confirmation_status": "Whether the holiday is confirmed or still pending verification.",
    "notes": "Additional administrator context; defaults to empty text.",
    "weekday": "Weekday number from 0 through 6; the exact mapping is an application convention.",
    "label": "Display label for the weekly-holiday rule or registered device.",
    "is_enabled": "Whether this weekly-holiday rule is active; defaults to true.",
    "location_key": "Identifier constrained to the single primary workplace row.",
    "location_name": "Required workplace display name.",
    "latitude": "Required workplace latitude in the valid range from -90 to 90 degrees.",
    "longitude": "Required workplace longitude in the valid range from -180 to 180 degrees.",
    "radius_meters": "Geofence radius; default and CHECK both lock it to exactly 600 metres.",
    "actor_uid": "UID of the administrator who performed the logged action.",
    "actor_email": "Email snapshot of the administrator who performed the logged action.",
    "action": "Action name describing what the administrator changed.",
    "previous_value": "Text snapshot of the prior value; defaults to empty text.",
    "new_value": "Text snapshot of the new value; defaults to empty text.",
    "report_year": "Report year, restricted to the supported range 2020–2100.",
    "report_month": "Calendar month number from 1 through 12.",
    "generated_at": "Report generation time with time zone; defaults to the current time.",
    "generated_by_uid": "UID of the account that generated the report.",
    "record_count": "Number of source rows represented by the report; cannot be negative.",
    "device_key": "Identifier for the registered browser installation; it is not hardware-backed identity proof.",
    "platform": "Browser/device platform label recorded during registration.",
    "last_seen_at": "Most recent device activity timestamp; defaults to now.",
    "granted_by_uid": "UID of the owner/administrator who granted moderator access.",
    "granted_at": "Time at which moderator access was granted; defaults to now.",
}


def explanation_for(line, table_name):
    s = line.strip()
    if not s:
        return "Blank line used only to separate statements; it has no database effect."
    if s.startswith("--"):
        comment = s[2:].strip()
        return f"Comment: {SQL_COMMENT_TRANSLATION.get(comment, comment)}"
    if s.startswith("CREATE TABLE "):
        name = s.split()[2]
        return f"Begins the `{name}` table for {TABLE_PURPOSE.get(name, 'the data described by its columns')}."
    if s.startswith("CREATE INDEX "):
        return f"Creates the named lookup index `{s.split()[2]}` to speed up the following query pattern."
    if s.startswith("CREATE VIEW "):
        name = s.split()[2]
        return f"Defines the read-only derived view `{name}` for completed attendance days."
    if s.startswith("SELECT "):
        return "Lists the columns returned by this view/query; it does not copy data into another table."
    if s.startswith("FROM "):
        return f"Reads source rows from `{s.split()[1]}`."
    if s.startswith("WHERE "):
        return "Starts the filter condition for which rows the view exposes."
    if s.startswith("AND "):
        if "check_in_at" in s:
            return "Also requires a non-null check-in timestamp, so a check-out alone is not enough."
        if "check_out_at" in s:
            return "Also requires a non-null check-out timestamp; both punches are needed for a complete day."
        return "Adds another required condition to the current WHERE filter."
    if s == ");":
        return "Closes the current CREATE TABLE, CREATE VIEW, or index statement."
    if s == ");" or s == "));":
        return "Closes the current constraint/value list and continues or ends the surrounding statement."
    if s.startswith("ON "):
        tail = s[3:].rstrip(";")
        if "(" in tail:
            target, cols = tail.split("(", 1)
            return f"Builds the index on `{target.strip()}` using `{cols.rstrip(');').strip()}` (date descending when marked DESC)."
        return f"Names `{tail}` as the table indexed by the preceding CREATE INDEX."
    if s.startswith("REFERENCES "):
        target = s[len("REFERENCES "):].rstrip(",")
        if "ON DELETE CASCADE" in s:
            return f"Foreign key to `{target.split(' ON DELETE')[0]}`; deleting the referenced parent also deletes this dependent row."
        if "ON DELETE RESTRICT" in s:
            return f"Foreign key to `{target.split(' ON DELETE')[0]}`; deletion of a referenced parent is blocked."
        return f"Foreign key requiring a matching referenced row in `{target}`."
    if s.startswith("CHECK (") or s.startswith("CHECK("):
        if "employee_code ~" in s:
            return "CHECK constraint: accepts exactly five ASCII digits for an employee code."
        if "char_length" in s:
            return "CHECK constraint: the full name must contain between 2 and 120 characters."
        if "device_status IN" in s:
            return "CHECK constraint: device state must be one of the three listed lowercase values."
        if "status IN" in s:
            return "CHECK constraint: only the explicitly enumerated status/category values are accepted."
        if "BETWEEN -90 AND 90" in s:
            return "CHECK constraint: latitude must stay between -90 and 90 degrees."
        if "BETWEEN -180 AND 180" in s:
            return "CHECK constraint: longitude must stay between -180 and 180 degrees."
        if "check_out_at IS NULL OR check_in_at IS NOT NULL" in s:
            return "CHECK constraint: a checkout cannot be recorded unless a check-in exists."
        if "check_out_at >= check_in_at" in s:
            return "CHECK constraint: checkout time cannot precede check-in time."
        if "end_date >= start_date" in s:
            return "CHECK constraint: the vacation end date must be on or after its start date."
        if "total_working_days >= 0" in s or "record_count >= 0" in s:
            return "CHECK constraint: this count cannot be negative."
        if "weekday BETWEEN 0 AND 6" in s:
            return "CHECK constraint: weekday uses an integer from 0 through 6."
        if "location_key = 'primary'" in s:
            return "CHECK constraint: only the `primary` workplace key is permitted."
        if "radius_meters = 600" in s:
            return "CHECK constraint: the allowed radius is exactly 600 metres."
        if "report_year BETWEEN" in s:
            return "CHECK constraint: report year is limited to 2020–2100."
        if "report_month BETWEEN" in s:
            return "CHECK constraint: report month must be 1–12."
        if "vacation_type IN" in s:
            return "CHECK constraint: vacation type must be one of the listed categories."
        return "CHECK constraint: validates the condition shown in the SQL expression."
    if s in {")),'", ")),", "))"}:
        return "Closes the enum-like CHECK list and its condition; a comma continues the table definition when present."
    if s.startswith("'") and (s.endswith(",") or s.endswith("'")):
        return "Adds one more allowed literal value to the immediately preceding CHECK list."
    if s.endswith("')),") or s.endswith("'))) ,"):
        return "Finishes the permitted-value list and CHECK constraint; the comma continues the table definition."
    if s.startswith("PRIMARY KEY ("):
        if table_name == "attendances":
            return "Declares a composite primary key: one employee can have at most one attendance row per work date."
        if table_name == "monthly_reports":
            return "Declares a composite primary key: at most one archive row is allowed for each year/month pair."
        return "Declares a composite primary key made from the listed columns."
    if s.startswith("CHECK (") and " OR " in s:
        return "Applies a row-level validity rule to the timestamp relationship shown."

    # Column declaration: explain its SQL type and important constraints in context.
    import re
    match = re.match(r"([a-z_]+)\s+(DOUBLE PRECISION|TIMESTAMPTZ|SMALLINT|INTEGER|BOOLEAN|UUID|DATE|TEXT)(.*)$", s.rstrip(","))
    if match:
        column, sql_type, tail = match.groups()
        note = FIELD_NOTES.get(column, f"Defines the `{column}` column on `{table_name}`.")
        extras = []
        if "PRIMARY KEY" in tail and column not in {"employee_code", "firebase_uid", "location_key", "weekday", "id"}:
            extras.append("primary key (unique and non-null)")
        elif "PRIMARY KEY" in tail and column == "firebase_uid":
            extras.append("primary key, so each Authentication UID has at most one link/device/moderator row")
        elif "PRIMARY KEY" in tail and column == "id":
            extras.append("primary key, so this generated UUID uniquely identifies the row")
        if "UNIQUE" in tail:
            extras.append("unique constraint prevents duplicate values")
        if "NOT NULL" in tail:
            extras.append("required field")
        if "DEFAULT NOW()" in tail:
            extras.append("defaults to the current timestamp")
        if "DEFAULT TRUE" in tail:
            extras.append("defaults to true")
        if "DEFAULT FALSE" in tail:
            extras.append("defaults to false")
        if "DEFAULT 'PENDING'" in tail:
            extras.append("defaults to PENDING")
        if "DEFAULT 'ASSIGNED'" in tail:
            extras.append("defaults to ASSIGNED")
        if "DEFAULT 'unassigned'" in tail:
            extras.append("defaults to unassigned")
        if "DEFAULT 'primary'" in tail:
            extras.append("defaults to primary")
        if "DEFAULT ''" in tail:
            extras.append("defaults to empty text")
        if "DEFAULT 0" in tail:
            extras.append("defaults to zero")
        if "gen_random_uuid()" in tail:
            extras.append("generates a UUID automatically")
        if column == "radius_meters":
            extras.append("fixed at exactly 600 m by its CHECK constraint")
        if column == "employee_code" and table_name == "employees":
            extras.append("primary key; next line enforces the five-digit format")
        if column in {"check_in_latitude", "check_in_longitude", "check_out_latitude", "check_out_longitude", "latitude", "longitude", "radius_meters", "weekday", "report_year", "report_month", "total_working_days", "record_count"} and "CHECK" in tail:
            extras.append("validated by the inline CHECK condition")
        suffix = " Additional SQL constraints: " + "; ".join(extras) + "." if extras else ""
        return f"`{column}` is declared as `{sql_type}`. {note}{suffix}"

    if s.startswith("CHECK ("):
        return "Adds a row-level CHECK rule; values must satisfy the Boolean expression inside the parentheses."
    if s.endswith(","):
        return "Continues the current SQL table definition; the comma separates this item from the next column or constraint."
    if s.endswith(";"):
        return "Terminates the current SQL statement."
    return f"SQL continuation for `{table_name}`; it completes the preceding column, constraint, or statement."


def sql_rows():
    lines = SQL_PATH.read_text(encoding="utf-8").splitlines()
    rows = []
    table = "schema"
    for idx, raw in enumerate(lines, start=1):
        text = raw.strip()
        if not text:
            continue
        if text.startswith("CREATE TABLE "):
            table = text.split()[2]
        elif text.startswith("CREATE VIEW "):
            table = text.split()[2]
        display = raw
        if text.startswith("--"):
            comment = text[2:].strip()
            display = "-- " + SQL_COMMENT_TRANSLATION.get(comment, comment)
        rows.append((idx, display, explanation_for(raw, table)))
    if len(rows) != sum(1 for line in lines if line.strip()):
        raise RuntimeError("Not every non-empty SQL source line was annotated.")
    return rows


def write_annotations(rows):
    out = [
        "# PostgreSQL attendance schema — line-by-line explanation",
        "",
        "This is an explanatory copy of the SQL attachment. It is documentation only and has not been run or applied. Arabic SQL comments are translated to English in this display; SQL statements are unchanged. Blank lines are omitted because they are visual spacing only; source line numbers still match `POSTGRESQL_SCHEMA_SIMULATION.sql`.",
        "",
        "| Source line | SQL | Explanation |",
        "| ---: | --- | --- |",
    ]
    for number, code, note in rows:
        escaped_code = code.replace("|", "\\|").replace("`", "\\`")
        out.append(f"| {number} | `{escaped_code}` | {note} |")
    out.extend([
        "",
        "## Important implementation boundary",
        "",
        "The running application currently uses Firebase Authentication and Cloud Firestore. This PostgreSQL DDL is a proposed relational model only. Firebase SQL Connect expects a GraphQL `.gql` application schema and connector operations; deployment tooling derives and migrates the PostgreSQL schema. Do not paste this raw SQL into the Firebase schema generator, and do not execute it against the live project without a reviewed migration plan.",
        "",
        "This script contains `CREATE TABLE`, `CREATE INDEX`, and `CREATE VIEW` statements only. It contains no `DROP TABLE`, `DELETE`, `INSERT`, or `UPDATE` statements.",
        "",
    ])
    OUT_ANNOTATIONS.write_text("\n".join(out), encoding="utf-8")


def image_flowable(path, max_w, max_h):
    img = Image(str(path))
    scale = min(max_w / img.imageWidth, max_h / img.imageHeight)
    img.drawWidth = img.imageWidth * scale
    img.drawHeight = img.imageHeight * scale
    return img


def make_photo_page():
    styles = {
        "title": ParagraphStyle("photoTitle", fontName="Helvetica-Bold", fontSize=20, leading=24, textColor=colors.HexColor("#111111"), spaceAfter=8),
        "intro": ParagraphStyle("photoIntro", fontName="Helvetica", fontSize=9.2, leading=13, textColor=colors.HexColor("#333333"), spaceAfter=10),
        "caption": ParagraphStyle("photoCaption", fontName="Helvetica-Bold", fontSize=9.2, leading=12, textColor=colors.HexColor("#111111"), spaceBefore=5, spaceAfter=2),
        "small": ParagraphStyle("photoSmall", fontName="Helvetica", fontSize=7.4, leading=10, textColor=colors.HexColor("#555555"), spaceAfter=6),
        "note": ParagraphStyle("photoNote", fontName="Helvetica", fontSize=8.5, leading=12, textColor=colors.HexColor("#333333"), spaceBefore=9, spaceAfter=6),
    }
    story = [
        Paragraph("Photo references and product context", styles["title"]),
        Paragraph("The photographs below are real editorial images used to illustrate the workplace and mobile-location context of the RU here? project. They are stock photographs, not screenshots of this application and not depictions of its users or configured workplace.", styles["intro"]),
    ]
    image_row = [image_flowable(x["path"], 3.43 * inch, 2.0 * inch) for x in PHOTO_SOURCES]
    table = Table([image_row], colWidths=[3.53 * inch, 3.53 * inch], hAlign="LEFT")
    table.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 8), ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]))
    story.append(table)
    caption_cells = []
    for source in PHOTO_SOURCES:
        caption_cells.append([
            Paragraph(source["title"], styles["caption"]),
            Paragraph(f"{source['credit']} · <link href='{source['url']}' color='#111111'>View original on Unsplash</link> · Free to use under the Unsplash License.", styles["small"]),
        ])
    captions = Table([[caption_cells[0], caption_cells[1]]], colWidths=[3.53 * inch, 3.53 * inch], hAlign="LEFT")
    captions.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 9), ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 0)]))
    story.extend([
        captions,
        Spacer(1, 12),
        Paragraph("How the product uses these ideas", styles["caption"]),
        Paragraph("A manager maintains employee profiles, leave decisions, holiday configuration, reports, and a workplace center. Employees use a mobile-first screen to request browser location, see the geofence state, and submit check-in or check-out. The configured circle is 600 metres in radius. Browser GPS and client-side calculations are a usability control only; trusted server validation is needed for security-sensitive enforcement.", styles["note"]),
        Paragraph("Current database versus the requested SQL model", styles["caption"]),
        Paragraph("The deployed frontend currently connects to Firebase Authentication and Cloud Firestore. The PostgreSQL SQL file in this report is a conceptual relational schema, not the live database schema. Firebase SQL Connect uses GraphQL `.gql` schema and connector definitions; the Firebase tooling translates approved schema changes into Cloud SQL PostgreSQL migrations. The SQL Connect schema guide and migration guide are linked below. Do not paste the SQL file into the SQL Connect schema generator.", styles["note"]),
        Paragraph("Schema review before adoption", styles["caption"]),
        Paragraph("The SQL requires five digits for employee codes, but the previously supplied owner code `6769` has four. Model the owner separately or revise the constraint before adopting this design. Add trusted checks that bind employee code to Firebase UID, maintain `updated_at`, calculate eligible workdays, and enforce owner roles and geofence rules on a server.", styles["note"]),
        Paragraph("Firebase references: <link href='https://firebase.google.com/docs/sql-connect/schemas-guide?hl=en' color='#111111'>SQL Connect schema guide</link> · <link href='https://firebase.google.com/docs/sql-connect/manage-schemas-and-connectors?hl=en' color='#111111'>schema migration workflow</link> · <link href='https://firebase.google.com/codelabs/firebase-dataconnect-web' color='#111111'>web setup codelab</link>.", styles["small"]),
    ])

    def chrome(canvas, document):
        canvas.saveState()
        canvas.setFont("Helvetica-Bold", 7)
        canvas.setFillColor(colors.HexColor("#666666"))
        canvas.drawRightString(A4[0] - 0.58 * inch, A4[1] - 0.32 * inch, "RU here?   |   VISUAL REFERENCES")
        canvas.setFont("Helvetica", 7)
        canvas.drawCentredString(A4[0] / 2, 0.3 * inch, "PROJECT REPORT APPENDIX   |   DECEMBER 2026")
        canvas.restoreState()

    pdf = SimpleDocTemplate(str(PHOTO_PDF), pagesize=A4, rightMargin=0.58 * inch, leftMargin=0.58 * inch, topMargin=0.65 * inch, bottomMargin=0.55 * inch, title="RU here? — Photo references")
    pdf.build(story, onFirstPage=chrome, onLaterPages=chrome)


def make_sql_appendix(rows):
    sql_page = landscape(A4)
    title = ParagraphStyle("sqlTitle", fontName="Helvetica-Bold", fontSize=19, leading=23, textColor=colors.HexColor("#111111"), spaceAfter=8)
    body = ParagraphStyle("sqlIntro", fontName="Helvetica", fontSize=8.3, leading=11, textColor=colors.HexColor("#333333"), spaceAfter=6)
    header = ParagraphStyle("sqlHeader", fontName="Helvetica-Bold", fontSize=7, leading=8, textColor=colors.white)
    code = ParagraphStyle("sqlCode", fontName="Courier", fontSize=6.7, leading=8.1, textColor=colors.HexColor("#111111"), splitLongWords=1, spaceAfter=0)
    explanation = ParagraphStyle("sqlExplain", fontName="Helvetica", fontSize=7.7, leading=9.1, textColor=colors.HexColor("#222222"), spaceAfter=0)
    story = [
        Paragraph("Appendix: PostgreSQL schema, explained line by line", title),
        Paragraph("The following is the SQL supplied for the project, paired with a plain-English explanation for each non-empty source line. Source line numbers refer to `POSTGRESQL_SCHEMA_SIMULATION.sql`; blank spacer lines are omitted. This is an illustrative PostgreSQL design only. It has not been run, connected, or applied to any database.", body),
        Paragraph("Current app data remains in Cloud Firestore. SQL Connect is a separate option: Firebase documents a GraphQL application schema, connectors, and a CLI migration workflow for Cloud SQL. Schema deployments can include destructive changes, so review the generated diff and preserve backups before any future migration. See the linked Firebase documents on the visual references page.", body),
    ]
    data = [[Paragraph("Line", header), Paragraph("SQL source", header), Paragraph("What this line does", header)]]
    for number, source, note in rows:
        leading = len(source) - len(source.lstrip(" "))
        shown = "&nbsp;" * leading + escape(source.lstrip(" "))
        data.append([Paragraph(str(number), explanation), Paragraph(shown, code), Paragraph(escape(note), explanation)])
    table = LongTable(data, colWidths=[0.42 * inch, 4.2 * inch, 6.0 * inch], repeatRows=1, hAlign="LEFT", splitByRow=1)
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#171717")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F3F3F3")]),
        ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#D8D8D8")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 3.2),
        ("RIGHTPADDING", (0, 0), (-1, -1), 3.2),
        ("TOPPADDING", (0, 0), (-1, -1), 2.1),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2.1),
    ]))
    story.append(table)
    notes_head = ParagraphStyle("sqlNotesHead", fontName="Helvetica-Bold", fontSize=10, leading=12, textColor=colors.HexColor("#111111"), spaceBefore=5, spaceAfter=3)
    notes_body = ParagraphStyle("sqlNotesBody", fontName="Helvetica", fontSize=7.7, leading=9.2, textColor=colors.HexColor("#333333"), spaceAfter=3)
    story.append(KeepTogether([
        Spacer(1, 8),
        Paragraph("What the SQL does and does not do", notes_head),
        Paragraph("The supplied script defines tables, indexes, and one view. It inserts no records and contains no DROP, DELETE, UPDATE, or INSERT statement. `ON DELETE RESTRICT` blocks deletion of a referenced parent row; `ON DELETE CASCADE` describes dependent-row cleanup if a referenced account is deleted. Those clauses do not delete anything unless a separate delete operation occurs.", notes_body),
        Paragraph("The application still uses Firestore. Treat this PostgreSQL schema as a design reference until the system is deliberately migrated through reviewed SQL Connect GraphQL schema files and migrations.", notes_body),
    ]))

    def chrome(canvas, document):
        canvas.saveState()
        canvas.setStrokeColor(colors.HexColor("#E1E1E1"))
        canvas.setLineWidth(0.4)
        canvas.line(0.48 * inch, sql_page[1] - 0.43 * inch, sql_page[0] - 0.48 * inch, sql_page[1] - 0.43 * inch)
        canvas.setFont("Helvetica-Bold", 7)
        canvas.setFillColor(colors.HexColor("#666666"))
        canvas.drawRightString(sql_page[0] - 0.48 * inch, sql_page[1] - 0.32 * inch, "RU here?   |   POSTGRESQL LINE-BY-LINE APPENDIX")
        canvas.setFont("Helvetica", 7)
        canvas.drawCentredString(sql_page[0] / 2, 0.28 * inch, f"SQL IS DOCUMENTATION ONLY   |   APPENDIX PAGE {document.page}")
        canvas.restoreState()

    pdf = SimpleDocTemplate(str(SQL_PDF), pagesize=sql_page, rightMargin=0.48 * inch, leftMargin=0.48 * inch, topMargin=0.62 * inch, bottomMargin=0.5 * inch, title="RU here? — PostgreSQL schema line-by-line explanation")
    pdf.build(story, onFirstPage=chrome, onLaterPages=chrome)


def main():
    for source in PHOTO_SOURCES:
        if not source["path"].exists():
            raise FileNotFoundError(source["path"])
    if not BASE_PDF.exists() or not SQL_PATH.exists():
        raise FileNotFoundError("Expected the existing report and attached SQL copy in docs/.")
    rows = sql_rows()
    write_annotations(rows)
    make_photo_page()
    make_sql_appendix(rows)
    writer = PdfWriter()
    for path in (BASE_PDF, PHOTO_PDF, SQL_PDF):
        for page in PdfReader(str(path)).pages:
            writer.add_page(page)
    writer.add_metadata({"/Title": "RU here? — Complete project report and annotated PostgreSQL schema", "/Author": "RU here? Project Team", "/Subject": "Application mechanism, data model, and line-by-line SQL appendix"})
    with OUT_PDF.open("wb") as stream:
        writer.write(stream)
    for temp in (PHOTO_PDF, SQL_PDF):
        temp.unlink(missing_ok=True)
    print(f"Annotated {len(rows)} non-empty SQL source lines.")
    print(OUT_PDF)
    print(OUT_ANNOTATIONS)


if __name__ == "__main__":
    main()
