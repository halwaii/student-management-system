import { formatMoney, upcomingExams } from '../utils/records'

const count = (rows, key, value) => rows.filter((row) => row[key] === value).length
const distinct = (rows, key) => new Set(rows.map((row) => row[key])).size
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0)
const average = (rows, key) => rows.length ? (sum(rows, key) / rows.length).toFixed(1) : '—'

export const moduleInsights = {
  students: ['indigo', 'people', (rows) => [['Student records', rows.length], ['Active students', count(rows, 'status', 'Active')], ['Departments represented', distinct(rows, 'departmentId')]]],
  enrollment: ['teal', 'people', (rows) => [['Total enrollments', rows.length], ['Currently enrolled', count(rows, 'status', 'Enrolled')], ['Completed enrollments', count(rows, 'status', 'Completed')]]],
  faculty: ['blue', 'people', (rows) => [['Faculty members', rows.length], ['Professors', count(rows, 'designation', 'Professor')], ['Departments represented', distinct(rows, 'departmentId')]]],
  fees: ['amber', 'people', (rows) => [['Total assessed', formatMoney(sum(rows, 'total'))], ['Collected', formatMoney(sum(rows, 'paid'))], ['Outstanding', formatMoney(sum(rows, 'pending'))]]],
  departments: ['violet', 'academics', (rows, records) => [['Academic departments', rows.length], ['Courses offered', records.courses.length], ['Department heads', distinct(rows, 'hod')]]],
  courses: ['teal', 'academics', (rows) => [['Courses offered', rows.length], ['Departments represented', distinct(rows, 'departmentId')], ['Average credits', average(rows, 'credits')]]],
  subjects: ['cyan', 'academics', (rows) => [['Subjects offered', rows.length], ['Courses represented', distinct(rows, 'courseId')], ['Semesters covered', distinct(rows, 'semester')]]],
  classrooms: ['orange', 'academics', (rows) => [['Classrooms', rows.length], ['Available rooms', count(rows, 'availability', 'Available')], ['Total seating capacity', sum(rows, 'capacity')]]],
  attendance: ['green', 'operations', (rows) => [['Attendance entries', rows.length], ['Marked present', count(rows, 'status', 'Present')], ['Marked absent', count(rows, 'status', 'Absent')]]],
  results: ['violet', 'operations', (rows) => [['Published results', rows.length], ['Passed', count(rows, 'status', 'Pass')], ['Average marks / 100', average(rows, 'marks')]]],
  library: ['cyan', 'operations', (rows) => [['Books in catalogue', rows.length], ['Available books', count(rows, 'availability', 'Available')], ['Issued books', count(rows, 'availability', 'Issued')]]],
  examinations: ['rose', 'operations', (rows, records) => [['Examinations', rows.length], ['Upcoming exams', upcomingExams(records).length], ['Classrooms assigned', distinct(rows, 'classroomId')]]],
}
