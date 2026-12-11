import { useState } from 'react'
import { BookOpen, Check, IndianRupee } from 'lucide-react'
import { formatDate, formatMoney, initials, recordLabel } from '../utils/records'
import Badge from './Badge'
import AnimatedNumber from './AnimatedNumber'

function Directory({ records, enrolled }) {
  const [first, second, third] = records.students
  return <div className="demo-directory">
    <div className="demo-label">{enrolled ? 'Enrollment register' : 'Student directory'}<span>Sample records</span></div>
    {[first, second, third].map((student, index) => <div className="demo-person" key={student.id} style={{ '--delay': (index * .17 + .12) + 's' }}>
      <span className="initials">{initials(student.name)}</span><span><strong>{student.name}</strong><small>{recordLabel(records, 'departments', student.departmentId)}</small></span>
      <Badge value={enrolled ? 'Enrolled' : student.status} />
    </div>)}
    <div className="demo-success"><Check size={14} />{enrolled ? 'Enrollment saved' : 'New student added'}</div>
  </div>
}

function Attendance({ records }) {
  const rows = records.attendance.slice(0, 15)
  const present = rows.filter((row) => row.status === 'Present').length
  const percent = Math.round(present / rows.length * 100)
  return <div className="demo-attendance">
    <div className="demo-label">Class attendance<span>{formatDate(rows[0].date)}</span></div>
    <div className="attendance-demo-body">
      <div className="attendance-demo-cells" aria-hidden="true">{rows.map((row, i) => <i key={row.id} data-present={row.status === 'Present'} style={{ '--delay': (i * .045 + .14) + 's' }}>{row.status === 'Present' ? <Check size={13} /> : '–'}</i>)}</div>
      <div className="demo-ring"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="25" /><circle className="demo-ring-fill" cx="30" cy="30" r="25" pathLength="100" strokeDasharray={percent + ' 100'} /></svg><strong>{percent}%</strong></div>
    </div>
    <div className="demo-success"><Check size={14} />{present} of {rows.length} marked present</div>
  </div>
}

function Fees({ records }) {
  const fee = records.fees.find((row) => row.status === 'Pending')
  return <div className="demo-fees">
    <div className="demo-label">Fee payment<span>{formatMoney(fee.total)} invoice</span></div>
    <div className="demo-fee-body"><span className="feature-icon"><IndianRupee size={17} /></span><div><small>Outstanding balance</small><div className="demo-swap demo-balance"><strong className="demo-before">{formatMoney(fee.pending)}</strong><strong className="demo-after">{formatMoney(0)}</strong></div></div>
      <div className="demo-swap"><span className="demo-before"><Badge value="Pending" /></span><span className="demo-after"><Badge value="Paid" /></span></div>
    </div>
    <div className="demo-payment-meter"><i /></div>
    <div className="demo-success"><Check size={14} />Payment recorded</div>
  </div>
}

function Results({ records, published }) {
  const [selected, setSelected] = useState(null)
  const scores = records.results.slice(0, 5)
  const points = scores.map(({ marks }, i) => [10 + i * 45, 89 - marks * .76])
  return <div className="demo-results">
    <div className="demo-label">Assessment scores<span>Out of 100</span></div>
    <div className="demo-score-chart">
      <svg viewBox="0 0 200 92" preserveAspectRatio="none" aria-hidden="true"><path d="M0 23H200 M0 46H200 M0 69H200" className="demo-chart-grid" /><polyline className="demo-drawn-line" points={points.map((point) => point.join(',')).join(' ')} /></svg>
      {points.map(([x, y], i) => <button type="button" className="demo-score-point" key={scores[i].id} style={{ left: x / 2 + '%', top: y / .92 + '%' }}
        data-selected={selected === i} aria-pressed={selected === i} onClick={() => setSelected(selected === i ? null : i)}
        aria-label={recordLabel(records, 'students', scores[i].studentId) + ', ' + scores[i].marks + ' out of 100, grade ' + scores[i].grade}>
        <span aria-hidden="true">{scores[i].marks} · {scores[i].grade}</span></button>)}
    </div>
    <div className="demo-grade"><span>{published ? 'Results published' : 'Latest sample grade'}</span><Badge value={scores.at(-1).status} /><strong><AnimatedNumber value={scores.at(-1).marks} /> / 100</strong></div>
  </div>
}

function Faculty({ records }) {
  return <div className="demo-faculty">
    <div className="demo-label">Faculty profiles<span>Academic staff</span></div>
    {records.faculty.slice(0, 2).map((member, index) => <div className="demo-profile" key={member.id} style={{ '--delay': (.16 + index * .28) + 's' }}>
      <span className="initials">{initials(member.name.replace(/^(Dr|Prof)\. /, ''))}</span>
      <div><strong>{member.name}</strong><small>{recordLabel(records, 'departments', member.departmentId)}</small></div><Badge value={member.designation} tone="blue" />
    </div>)}
  </div>
}

function Library({ records, issued }) {
  return <div className="demo-library">
    <div className="demo-label">Circulation desk<span>Sample loans</span></div>
    {records.library.slice(0, issued ? 1 : 2).map((book, index) => <div className="demo-book" key={book.id}>
      <span className="demo-cover" aria-hidden="true"><BookOpen size={16} /></span><strong>{book.name}</strong>
      <div className="demo-swap"><span className="demo-before"><Badge value={index || issued ? 'Available' : 'Issued'} /></span><span className="demo-after"><Badge value={index || issued ? 'Issued' : 'Available'} /></span></div>
    </div>)}
    <div className="demo-success"><Check size={14} />{issued ? 'Loan issued' : 'Return and new loan recorded'}</div>
  </div>
}

function Exams({ data }) {
  const exam = data.exams[0]
  const date = new Date(exam.date + 'T00:00:00')
  const offset = (date.getDay() + 6) % 7
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(date)
    day.setDate(day.getDate() + i - offset)
    return day.getDate()
  })
  return <div className="demo-exams">
    <div className="demo-label">Examination calendar<span>{new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(date)}</span></div>
    <div className="demo-calendar">{days.map((day, i) => <span key={i} data-exam={i === offset}><small>{'MTWTFSS'[i]}</small><b>{day}</b></span>)}</div>
    <div className="demo-event"><strong>{exam.name}</strong><Badge value="Upcoming" /></div>
  </div>
}

function Analytics({ records, data }) {
  const max = Math.max(...data.months.map((row) => row.Students), 1)
  return <div className="demo-analytics">
    <div className="demo-label">Campus overview<span>Six months</span></div>
    <div className="demo-kpis"><span><small>Student records</small><strong><AnimatedNumber value={records.students.length} /></strong></span><span><small>Attendance</small><strong>{data.attendance}</strong></span></div>
    <div className="demo-bars" aria-label="Monthly enrollments">{data.months.map((row, i) => <div key={row.name} title={row.name + ': ' + row.Students}><i style={{ height: (43 * row.Students / max + 3) + 'px', '--delay': (.08 * i) + 's' }} /><small>{row.name}</small></div>)}</div>
  </div>
}

export default function CampusDemo({ feature, records, data, story = false }) {
  switch (feature) {
    case 'students': return <Directory records={records} enrolled={story} />
    case 'attendance': return <Attendance records={records} />
    case 'fees': return <Fees records={records} />
    case 'results': return <Results records={records} published={story} />
    case 'faculty': return <Faculty records={records} />
    case 'library': return <Library records={records} issued={story} />
    case 'examinations': return <Exams data={data} />
    default: return <Analytics records={records} data={data} />
  }
}
