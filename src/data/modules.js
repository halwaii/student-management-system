import {
  Armchair, BookOpen, Building2, CalendarDays, ClipboardCheck, GraduationCap,
  LayoutDashboard, LibraryBig, NotebookPen, ReceiptIndianRupee, ScrollText,
  UserRoundPlus, UsersRound,
} from 'lucide-react'

const field = (key, label, options = {}) => ({ key, label, ...options })
const choice = (key, label, choices) => field(key, label, { choices })
const relation = (key, label, source, optional = false) => field(key, label, { source, optional })
const number = (key, label, min, max, extra = {}) => field(key, label, { type: 'number', min, max, ...extra })
const date = (key, label) => field(key, label, { type: 'date' })
const status = (...choices) => choice('status', 'Status', choices)
const module = (title, singular, icon, description, fields, filters, columns) => ({
  title, singular, icon, description, fields, filters, columns: columns ?? fields,
})

export const dashboardLink = { key: 'dashboard', title: 'Overview', icon: LayoutDashboard, path: '/dashboard' }

export const modules = {
  students: module('Students', 'student', GraduationCap, 'Manage student profiles, admissions, and academic status.', [
    field('studentId', 'Student ID', { unique: true, example: 'CD-2026-037' }),
    field('name', 'Full name', { initials: true, heading: 'Student' }),
    field('email', 'Email', { type: 'email' }),
    field('phone', 'Phone', { type: 'tel' }),
    relation('departmentId', 'Department', 'departments'),
    choice('year', 'Year', ['Year 1', 'Year 2', 'Year 3', 'Year 4']),
    status('Active', 'Graduated', 'Inactive'),
    date('admissionDate', 'Admission date'),
  ], ['departmentId', 'year', 'status']),
  enrollment: module('Enrollment', 'enrollment', UserRoundPlus, 'Track the courses students have enrolled in.', [
    relation('studentId', 'Student', 'students'),
    relation('courseId', 'Course', 'courses'),
    date('date', 'Enrollment date'),
    status('Enrolled', 'Completed', 'Withdrawn'),
  ], ['courseId', 'status']),
  fees: module('Fees', 'fee record', ReceiptIndianRupee, 'Record student payments and track outstanding balances.', [
    relation('studentId', 'Student', 'students'),
    number('total', 'Total fees', 1, undefined, { money: true }),
    number('paid', 'Paid amount', 0, undefined, { money: true }),
  ], ['status'], [
    relation('studentId', 'Student', 'students'),
    field('total', 'Total fees', { money: true }),
    field('paid', 'Paid amount', { money: true }),
    field('pending', 'Pending amount', { money: true }),
    field('status', 'Status'),
  ]),
  courses: module('Courses', 'course', BookOpen, 'Manage undergraduate programmes, durations, and credit requirements.', [
    field('name', 'Course name', { unique: true }),
    relation('departmentId', 'Department', 'departments'),
    number('duration', 'Duration in years', 1, 8, { unit: 'yr', heading: 'Duration' }),
    number('credits', 'Credits', 1, 300),
  ], ['departmentId', 'duration']),
  departments: module('Departments', 'department', Building2, 'Maintain academic departments and their heads.', [
    field('name', 'Department name', { unique: true }),
    field('hod', 'Head of department', { heading: 'HOD' }),
    field('description', 'Description', { type: 'textarea' }),
  ], ['hod']),
  subjects: module('Subjects', 'subject', NotebookPen, 'Organise subjects by course and semester.', [
    field('name', 'Subject name'),
    relation('courseId', 'Course', 'courses'),
    number('semester', 'Semester', 1, 16),
    number('credits', 'Credits', 1, 30),
  ], ['courseId', 'semester']),
  faculty: module('Faculty', 'faculty member', UsersRound, 'Manage teaching staff and departmental assignments.', [
    field('name', 'Full name', { initials: true, heading: 'Faculty member' }),
    relation('departmentId', 'Department', 'departments'),
    choice('designation', 'Designation', ['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer']),
    field('email', 'Email', { type: 'email' }),
    field('phone', 'Phone', { type: 'tel' }),
  ], ['departmentId', 'designation']),
  classrooms: module('Classrooms', 'classroom', Armchair, 'Track teaching spaces, room capacities, and availability.', [
    field('name', 'Room number', { unique: true }),
    field('building', 'Building'),
    number('capacity', 'Capacity', 1, 1000),
    choice('availability', 'Availability', ['Available', 'Occupied', 'Maintenance']),
  ], ['building', 'availability']),
  results: module('Results', 'result', ScrollText, 'Record marks and view calculated grades and outcomes.', [
    relation('studentId', 'Student', 'students'),
    relation('subjectId', 'Subject', 'subjects'),
    number('marks', 'Marks out of 100', 0, 100, { heading: 'Marks' }),
  ], ['subjectId', 'status'], [
    relation('studentId', 'Student', 'students'),
    relation('subjectId', 'Subject', 'subjects'),
    number('marks', 'Marks', 0, 100),
    field('grade', 'Grade'),
    field('status', 'Status'),
  ]),
  attendance: module('Attendance', 'attendance record', ClipboardCheck, 'Record and review daily student attendance by subject.', [
    relation('studentId', 'Student', 'students'),
    relation('subjectId', 'Subject', 'subjects'),
    date('date', 'Date'),
    status('Present', 'Absent'),
  ], ['subjectId', 'date', 'status']),
  library: module('Library', 'book', LibraryBig, 'Manage the book catalogue and student loans.', [
    field('name', 'Book title'),
    field('author', 'Author'),
    field('category', 'Category'),
    relation('studentId', 'Issued to', 'students', true),
  ], ['category', 'availability'], [
    field('name', 'Book title'),
    field('author', 'Author'),
    field('category', 'Category'),
    relation('studentId', 'Issued to', 'students', true),
    field('availability', 'Availability'),
  ]),
  examinations: module('Examinations', 'examination', CalendarDays, 'Schedule exams and assign classrooms.', [
    field('name', 'Exam name'),
    relation('subjectId', 'Subject', 'subjects'),
    date('date', 'Exam date'),
    number('duration', 'Duration in minutes', 15, 480, { unit: 'min', heading: 'Duration' }),
    relation('classroomId', 'Classroom', 'classrooms'),
  ], ['subjectId', 'classroomId']),
}

export const navigation = [
  { title: 'Workspace', keys: ['dashboard'] },
  { title: 'People & records', keys: ['students', 'enrollment', 'faculty', 'fees'] },
  { title: 'Academics', keys: ['departments', 'courses', 'subjects', 'classrooms'] },
  { title: 'Campus operations', keys: ['attendance', 'results', 'library', 'examinations'] },
].map(({ title, keys }) => ({
  title,
  links: keys.map((key) => key === 'dashboard'
    ? dashboardLink
    : { key, title: modules[key].title, icon: modules[key].icon, path: '/' + key }),
}))
