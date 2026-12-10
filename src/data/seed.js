import { dateKey, shiftDays, withCalculatedFields } from '../utils/records.js'

const departmentDetails = [
  ['Computer Science', 'Dr. Meera Iyer', 'Software, computing systems, and data science.'],
  ['Commerce', 'Dr. Suresh Nair', 'Accounting, finance, and taxation.'],
  ['Management Studies', 'Dr. Kavita Menon', 'Business administration and entrepreneurship.'],
  ['Physics', 'Dr. Arvind Rao', 'Theoretical and experimental physical sciences.'],
  ['English', 'Dr. Nandini Sen', 'Literature, linguistics, and communication.'],
  ['Mathematics', 'Dr. Rajiv Gupta', 'Pure mathematics, statistics, and applied methods.'],
]

const courseDetails = [
  ['B.Sc. Computer Science', 0, 3, 120],
  ['BCA', 0, 3, 120],
  ['B.Com. Accounting & Finance', 1, 3, 120],
  ['BBA', 2, 3, 120],
  ['B.Sc. Physics', 3, 3, 132],
  ['B.A. English', 4, 3, 120],
  ['B.Sc. Mathematics', 5, 3, 126],
  ['B.Com. Honours', 1, 4, 160],
]

const studentNames = [
  'Aarav Sharma', 'Diya Patel', 'Aditya Nair', 'Ananya Rao', 'Arjun Reddy', 'Isha Mehta',
  'Rohan Verma', 'Saanvi Joshi', 'Vivaan Shah', 'Kavya Iyer', 'Ishaan Gupta', 'Neha Kulkarni',
  'Devika Menon', 'Karan Malhotra', 'Priya Singh', 'Rahul Banerjee', 'Megha Das', 'Kabir Sethi',
  'Sneha Bhat', 'Vikram Shetty', 'Nisha Pillai', 'Aniket Bose', 'Riya Dasgupta', 'Siddharth Jain',
  'Aditi Desai', 'Harsh Kapoor', 'Pooja Yadav', 'Dhruv Saxena', 'Mira Krishnan', 'Anirudh Roy',
  'Sanya Chatterjee', 'Manav Bansal', 'Tanvi Naik', 'Yash Agarwal', 'Nandita Hegde', 'Rehan Khan',
]

const facultyNames = [
  'Dr. Meera Iyer', 'Dr. Suresh Nair', 'Dr. Kavita Menon', 'Dr. Arvind Rao', 'Dr. Nandini Sen',
  'Dr. Rajiv Gupta', 'Prof. Shruti Kulkarni', 'Prof. Rohit Sinha', 'Prof. Asha Thomas',
  'Dr. Mohan Krishnan', 'Prof. Leela Bose', 'Dr. Vikas Choudhary',
]

const subjectDetails = [
  ['Data Structures', 'Database Management Systems'],
  ['Web Development', 'Computer Networks'],
  ['Financial Accounting', 'Business Taxation'],
  ['Principles of Management', 'Marketing Management'],
  ['Classical Mechanics', 'Electromagnetism'],
  ['Indian Writing in English', 'Literary Criticism'],
  ['Linear Algebra', 'Probability and Statistics'],
  ['Corporate Accounting', 'Auditing Practices'],
]

const books = [
  ['Introduction to Algorithms', 'Thomas H. Cormen et al.', 'Computer Science'],
  ['Database System Concepts', 'Abraham Silberschatz et al.', 'Computer Science'],
  ['Financial Accounting', 'R. Narayanaswamy', 'Commerce'],
  ['Marketing Management', 'Philip Kotler and Kevin Lane Keller', 'Management'],
  ['Concepts of Physics', 'H. C. Verma', 'Physics'],
  ['Malgudi Days', 'R. K. Narayan', 'Literature'],
  ['The Discovery of India', 'Jawaharlal Nehru', 'History'],
  ['Higher Engineering Mathematics', 'B. S. Grewal', 'Mathematics'],
  ['India After Gandhi', 'Ramachandra Guha', 'History'],
  ['A Textbook of Business Law', 'P. P. S. Gogna', 'Commerce'],
]

const emailFor = (name, role) => name.toLowerCase().replace(/^(dr|prof)\. /, '').replaceAll(' ', '.') + '@' + role + '.campus.example'
const idFor = (prefix, index) => prefix + '-' + String(index + 1).padStart(3, '0')

export function createSeed(today = new Date()) {
  const departments = departmentDetails.map(([name, hod, description], index) => ({
    id: idFor('department', index), name, hod, description,
  }))
  const courses = courseDetails.map(([name, department, duration, credits], index) => ({
    id: idFor('course', index), name, departmentId: departments[department].id, duration, credits,
  }))
  const subjects = subjectDetails.flatMap((names, courseIndex) => names.map((name, index) => ({
    id: idFor('subject', courseIndex * 2 + index), name, courseId: courses[courseIndex].id,
    semester: index + 1, credits: index === 0 ? 4 : 3,
  })))
  const students = studentNames.map((name, index) => {
    const course = courses[index % courses.length]
    const monthOffset = index < 3 ? 0 : index < 8 ? 1 : index < 15 ? 2 : index < 20 ? 3 : index < 31 ? 4 : 5
    const month = new Date(today.getFullYear(), today.getMonth() - monthOffset, 1)
    const monthDays = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
    month.setDate(1 + ((31 - index + 36) % (monthOffset === 0 ? today.getDate() : monthDays)))
    const year = index < 15 ? 1 : index < 25 ? 2 : 3
    return {
      id: idFor('student', index), studentId: idFor('CD-' + month.getFullYear(), index),
      name, email: emailFor(name, 'students'), phone: '+91 ' + (9001001200 + index),
      departmentId: course.departmentId, year: 'Year ' + year,
      status: index === 29 ? 'Inactive' : index === 35 ? 'Graduated' : 'Active',
      admissionDate: dateKey(month),
    }
  })
  const faculty = facultyNames.map((name, index) => ({
    id: idFor('faculty', index), name, departmentId: departments[index % departments.length].id,
    designation: index < 6 ? 'Professor' : index % 2 === 0 ? 'Assistant Professor' : 'Associate Professor',
    email: emailFor(name, 'faculty'), phone: '+91 ' + (9002001300 + index),
  }))
  const enrollment = students.map((student, index) => ({
    id: idFor('enrollment', index), studentId: student.id, courseId: courses[index % courses.length].id,
    date: student.admissionDate, status: student.status === 'Inactive' ? 'Withdrawn' : student.status === 'Graduated' ? 'Completed' : 'Enrolled',
  }))
  const fees = students.map((student, index) => {
    const total = [54000, 62000, 46000, 58000, 49000, 41000, 44000, 52000][index % courses.length]
    const paid = index % 11 === 0 ? 0 : index % 3 === 0 ? total * 0.65 : total
    return withCalculatedFields('fees', { id: idFor('fee', index), studentId: student.id, total, paid })
  })
  const classrooms = ['A-101', 'A-204', 'B-102', 'B-205', 'C-301', 'C-303', 'L-201', 'L-203'].map((name, index) => ({
    id: idFor('classroom', index), name, building: ['Tagore Block', 'Raman Block', 'Sarabhai Block', 'Central Lab'][Math.floor(index / 2)],
    capacity: [60, 45, 60, 80, 50, 55, 30, 35][index],
    availability: index === 7 ? 'Maintenance' : index === 3 ? 'Occupied' : 'Available',
  }))
  const results = students.slice(0, 28).map((student, index) => withCalculatedFields('results', {
    id: idFor('result', index), studentId: student.id,
    subjectId: subjects[(index % courses.length) * 2].id, marks: 31 + ((index * 17 + 23) % 67),
  }))
  const attendance = Array.from({ length: 8 }, (_, session) => students.slice(0, 30).map((student, index) => ({
    id: idFor('attendance', session * 30 + index), studentId: student.id,
    subjectId: subjects[(index % courses.length) * 2].id,
    date: dateKey(shiftDays(today, -26 + session * 3 + Math.floor(session / 2))),
    status: (index * 7 + session * 5) % (session === 2 || session === 3 ? 5 : 11) === 0 ? 'Absent' : 'Present',
  }))).flat()
  const library = books.map(([name, author, category], index) => withCalculatedFields('library', {
    id: idFor('book', index), name, author, category, studentId: index % 3 === 0 ? students[index].id : '',
  }))
  const examinations = [[0, 4, -4], [3, 0, 2], [4, 2, 5], [7, 5, 8], [10, 1, 12], [13, 3, 16]].map(([subject, room, offset], index) => ({
    id: idFor('exam', index), name: subjects[subject].name + ' ' + (index === 0 ? 'Quiz' : index % 2 === 0 ? 'Final' : 'Midterm'),
    subjectId: subjects[subject].id, classroomId: classrooms[room].id, date: dateKey(shiftDays(today, offset)),
    duration: index === 0 ? 60 : index % 2 === 0 ? 180 : 120,
  }))
  return { students, enrollment, fees, courses, departments, subjects, faculty, classrooms, results, attendance, library, examinations }
}
