# CampusDesk database-to-API mapping

> Historical design document. For the implemented endpoints and payloads, see [the current API contract](API_DOCUMENTATION.md).


This static review uses the supplied [SMS database schema](schema.sql). Physical identifiers below preserve the supplied casing. The [frontend contract](API_ENDPOINTS.md) uses logical JSON resources.

## Verified structure

- **14 tables, 14 single-column integer primary keys, 19 declared foreign keys.** The DDL declares no automatic key generation. Inserts will need an approved ID strategy. The client expects opaque string IDs unique per collection. The integer student PK differs from the institutional student code required by the student form.
- **One-to-one at most:** `Hostel.student_id` is required and unique. Each hostel row has one student and a student has at most one hostel row in this schema.
- **Many-to-many via enrollment:** Student and course are linked by `enrollment`, with both FKs required and a unique student/course pair. Other FK columns have no declared single-column uniqueness. The nullable `fees.student_id` permits unattached fee rows.
- **No explicit FK delete or update actions.** The frontend's demo cascades and library borrower clearing do not follow from this schema. Some update and deletion rules also depend on the selected database engine/version and column collation. No live behavior was tested.

## Physical tables, columns, and constraints

PKs are required. The Required and Nullable columns list the remaining columns as declared. `I` is INT, `V(n)` is VARCHAR(n), `D(p,s)` is DECIMAL(p,s), and `D` is DECIMAL without explicit precision or scale. Defaults do not make a column non-null.

| Table and PK | Required columns | Nullable columns | FKs, uniques, defaults and checks |
| --- | --- | --- | --- |
| DEPARTMENT · dept_id I | dept_name V(100) | student_name V(50), total_students I, total_faculty I, feedback FLOAT, budget D(10,2), hod_name V(50) | total_students ≥ 0 |
| student · student_id I | name V(50), dept_id I | email V(100), phone BIGINT, dob DATE, age I, gender V(10) | dept_id → DEPARTMENT.dept_id; email and phone UNIQUE; age ≥ 18; gender defaults to other |
| faculty · faculty_id I | dept_id I, faculty_name V(50) | email V(100), phone BIGINT, salary D(10,2), joining_date DATE | dept_id → DEPARTMENT.dept_id; email UNIQUE |
| COURSE · course_id I | course_Name V(10), COURSE_CODE V(20), INSTRUCTOR_NAME V(50) | FEES I, TOTAL_STUDENTS I | COURSE_CODE UNIQUE; FEES > 0; TOTAL_STUDENTS defaults to 0 |
| subjects · subject_id I | student_name V(50), student_id I, faculty_id I, course_id I | subject_name V(50), faculty_name V(50), marks D(5,2), semester I, lec_time I | student_id → student.student_id; faculty_id → faculty.faculty_id; course_id → COURSE.course_id; subject_name UNIQUE; lec_time defaults to 1 and must be > 0 |
| CLASSROOM · CLASS_ID I | student_id I, CLASS_NAME V(20), BUILDING_NAME V(50), COURSE_NAME V(50) | ROOM_NUMBER I, CAPACITY I, FLOOR_NUMBER I | student_id → student.student_id; ROOM_NUMBER UNIQUE; CAPACITY > 0; FLOOR_NUMBER ≥ 0 |
| enrollment · enrollment_id I | student_name V(20), course_id I, student_id I | applying_date DATE, semester I, fees_paid BOOL | course_id → COURSE.course_id; student_id → student.student_id; UNIQUE(student_id, course_id) |
| fees · fees_id I | student_name V(20), payment_method V(20) | student_id I, amount I, fees_paid BOOL, course_name V(20), payment_date DATE | student_id → student.student_id; amount defaults to 101010; payment_method must be upi, debit card, cash, or net banking |
| Examination · exam_id I | student_id I, exam_name V(100), subject_id I, total_marks I, passing_marks I | exam_date DATE, exam_type V(50) | student_id → student.student_id; subject_id → subjects.subject_id |
| Result · result_id I | student_id I, exam_id I, student_Fname V(200), student_Lname V(200), Subject_name V(200) | Student_department V(200), Semester V(200), marks_obtained D, max_marks I, Grade V(200) | student_id → student.student_id; exam_id → Examination.exam_id |
| Library · issue_id I | student_id I, book_title V(150), issue_date DATE, due_date DATE | isbn V(200), return_status V(200), fine V(200) | student_id → student.student_id |
| Attendance · attendance_id I | student_id I, subject_id I, attendance_date DATE | status V(20), total_lectures I, remarks V(100) | student_id → student.student_id; subject_id → subjects.subject_id; status defaults to Present; total_lectures ≥ 0 |
| Assignment · assignment_id I | subject_id I, faculty_id I, assignment_name V(100), assigned_date DATE | description TEXT, submission_date DATE, total_marks D(5,2), status V(20) | subject_id → subjects.subject_id; faculty_id → faculty.faculty_id; total_marks > 0; status defaults to Pending |
| Hostel · hostel_id I | student_id I, hostel_name V(100), room_number I, joining_date DATE | room_type V(30), monthly_fees D(10,2), hostel_status V(20) | student_id → student.student_id and UNIQUE; room_type defaults to Single; monthly_fees > 0; hostel_status defaults to Active |

## API mapping and unresolved fields

For each slug below, the inventory specifies proposed `/api/v1/{slug}/` and item operations. Current compatibility reads use `GET /records` and writes use the exact logical keys in [API_ENDPOINTS.md](API_ENDPOINTS.md). Candidate transformations require approval where marked. The schema is kept as supplied.

| Table | Frontend page and DRF slug | Direct/conditional mapping | Blocking mismatch or decision |
| --- | --- | --- | --- |
| DEPARTMENT | /departments → departments | dept_id → id; dept_name → name; hod_name → hod | No description column. Nullable HOD and DB absence of department name uniqueness differ from the form. HOD is text. Use counts from related authorized rows for dashboard unless counter policy is approved. |
| student | /students → students | student_id → id; name, email; dept_id → departmentId; phone BIGINT → string only for stored digits | No separate institutional student code, year, status, or admission date. Phone formatting, leading zeros, and + are not recoverable from BIGINT; email and phone nullability and SQL uniqueness differ from the form. DOB is not admission date. |
| faculty | /faculty → faculty | faculty_id → id; faculty_name → name; dept_id → departmentId; email; phone BIGINT → string | No designation. Email and phone are nullable. Salary and joining date are outside the current UI response. |
| COURSE | /courses → courses | course_id → id; course_Name → name | No department FK, duration or credits. The DB requires unique COURSE_CODE and INSTRUCTOR_NAME absent from the form. Ten-character names and code uniqueness do not match name-based UI validation. |
| subjects | /subjects → subjects | subject_id → id; subject_name → name; course_id → courseId; semester | No credits. Required student/faculty IDs and student_name have no input. This table's student-scoped row differs from the course subject catalogue. Name uniqueness and nullable fields require reconciliation. |
| CLASSROOM | /classrooms → classrooms | CLASS_ID → id; BUILDING_NAME → building; CAPACITY → capacity; candidate ROOM_NUMBER converted to string → name | No availability. Numeric room numbers cannot preserve labels such as A-101. Required student_id, CLASS_NAME, and COURSE_NAME are absent from the form. Do not substitute class name for room number silently. |
| enrollment | /enrollment → enrollments | enrollment_id → id; student_id → studentId; course_id → courseId; candidate applying_date → date | Confirm applying date means enrollment date. No workflow status. fees_paid is unrelated to Enrolled/Completed/Withdrawn. Required student_name needs an approved derivation and 20-character handling. DB rejects duplicate student/course pairs. |
| fees | /fees → fees | fees_id → id; student_id → studentId | One amount and a paid flag cannot represent assessed and partial paid separately. Required payment_method and student_name are absent from the form. Decide if this row is an assessment or a payment. Unattached rows cannot populate the required student reference. |
| Examination | /examinations → examinations | exam_id → id; exam_name → name; subject_id → subjectId; exam_date → date | No classroom FK or duration. Required student_id, total_marks and passing_marks are absent. The table has a student FK but the UI schedules shared exams. Nullable exam_date needs reconciliation. |
| Result | /results → results | result_id → id; student_id → studentId; resolve subject through Examination.subject_id where valid; candidate marks_obtained → marks after approved normalization | Required exam ID, first/last names and subject text are absent from form. Student–subject does not identify an exam. Confirm scale, grade thresholds and pass policy against exam totals/passing marks, including existing rows with missing maximum or marks. |
| Library | /library → library-books (blocked as proposed) | issue_id identifies a loan, not a stable book; book_title provides a display label | No standalone catalogue row, author or category. Borrower and issue/due dates are mandatory. Clearing student_id cannot implement return, and the UI cannot create a catalogue item without issuance. Decide catalogue vs. loan workflow and history policy before exposing writes. |
| Attendance | /attendance → attendance | attendance_id → id; student_id → studentId; subject_id → subjectId; attendance_date → date; status → status | All four form fields have columns. SQL allows null or arbitrary status, and includes total_lectures. Agree on Present/Absent normalization and whether rows are single events or aggregates before using dashboard counts. |
| Assignment | No management route or API resource | Required subject and faculty references | Unexposed. Deleting a related subject or faculty may be blocked by assignment rows. |
| Hostel | No management route or API resource | Required unique student reference | Unexposed. Deleting a student may be blocked by a hostel row. |

Do not send internal budget, feedback, salary, demographic fields, fines, payments metadata, assignment records, or hostel records simply because the schema contains them. Define the minimum allowed payload per screen and scope before backing the snapshot with real data.
