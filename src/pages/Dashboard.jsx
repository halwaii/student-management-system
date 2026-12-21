import { Link } from 'react-router-dom'
import { Activity, ArrowRight, ArrowUpRight, BookOpen, Building2, CalendarDays, ClipboardCheck, GraduationCap, ReceiptIndianRupee, UsersRound } from 'lucide-react'
import AnimatedNumber from '../components/AnimatedNumber'
import Badge from '../components/Badge'
import CampusChart from '../components/CampusCharts'
import { dashboardData, formatDate, formatMoney, initials, recordLabel } from '../utils/records'

const fullDate = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })
const monthDay = new Intl.DateTimeFormat('en-IN', { day: '2-digit' })
const monthName = new Intl.DateTimeFormat('en-IN', { month: 'short' })
const percent = (value) => value.toFixed(1) + '%'

export function MetricCard({ title, value, caption, icon: Icon, tone, to, format, progress }) {
  return <Link to={to} className={'panel metric-card metric-' + tone}>
    <span className="metric-top"><span className="metric-icon"><Icon size={20} strokeWidth={1.8} aria-hidden="true" /></span><ArrowUpRight className="metric-arrow" size={15} aria-hidden="true" /></span>
    <span className="metric-label">{title}</span>
    <strong>{typeof value === 'number' ? <AnimatedNumber value={value} format={format} /> : value}</strong>
    {progress !== undefined && <span className="metric-progress" aria-hidden="true"><i style={{ width: progress + '%' }} /></span>}
    <small>{caption}</small>
  </Link>
}

function PanelHeader({ title, description, children }) {
  return <div className="panel-heading"><div><h2>{title}</h2><p>{description}</p></div>{children}</div>
}

export function ChartPanel({ title, description, data, attendance }) {
  return <section className="panel chart-panel">
    <PanelHeader title={title} description={description}>
      <span className="chart-legend"><i aria-hidden="true" />{attendance ? 'Present' : 'Enrollments'}{attendance && <><i className="legend-absent" aria-hidden="true" />Absent</>}</span>
    </PanelHeader>
    <div className="chart-body"><CampusChart data={data} attendance={attendance} /></div>
  </section>
}

function PanelLink({ to, children }) {
  return <Link className="panel-link" to={to}>{children}<ArrowRight size={14} aria-hidden="true" /></Link>
}

function FeeOverview({ fees, pending }) {
  const paid = fees.reduce((sum, row) => sum + row.paid, 0)
  const total = paid + pending
  return <section className="panel detail-panel">
    <PanelHeader title="Fee overview" description="Payments across recorded fees"><PanelLink to="/fees">View fees</PanelLink></PanelHeader>
    <div className="fee-detail">
      <div className="detail-total"><strong>{formatMoney(total)}</strong><span>Total assessed</span></div>
      <div className="stacked-bar" aria-hidden="true"><i style={{ width: (total ? 100 * paid / total : 0) + '%' }} /></div>
      <dl className="detail-breakdown"><div><dt><i />Collected</dt><dd>{formatMoney(paid)}</dd></div><div><dt><i />Outstanding</dt><dd>{formatMoney(pending)}</dd></div></dl>
    </div>
  </section>
}

function AttendanceSummary({ rows, rate }) {
  const present = rows.filter((row) => row.status === 'Present').length
  const absent = rows.filter((row) => row.status === 'Absent').length
  return <section className="panel detail-panel">
    <PanelHeader title="Attendance summary" description="All recorded attendance"><PanelLink to="/attendance">View logs</PanelLink></PanelHeader>
    <div className="attendance-detail">
      <span className="attendance-ring" style={{ '--share': (Number.parseFloat(rate) || 0) + '%' }}><strong>{rate}</strong></span>
      <dl><div><dt>Present</dt><dd>{present}</dd></div><div><dt>Absent</dt><dd>{absent}</dd></div><div><dt>Total records</dt><dd>{rows.length}</dd></div></dl>
    </div>
  </section>
}

function CampusActivity({ records, admissions, exams }) {
  const latestEnrollment = [...records.enrollment].sort((a, b) => b.date.localeCompare(a.date))[0]
  const events = [
    admissions[0] && { icon: GraduationCap, title: 'Latest admission', detail: admissions[0].name, date: admissions[0].admissionDate, to: '/students?q=' + encodeURIComponent(admissions[0].studentId) },
    latestEnrollment && { icon: BookOpen, title: 'Latest enrollment', detail: recordLabel(records, 'students', latestEnrollment.studentId), date: latestEnrollment.date, to: '/enrollment?q=' + encodeURIComponent(recordLabel(records, 'students', latestEnrollment.studentId)) },
    exams[0] && { icon: CalendarDays, title: 'Next examination', detail: exams[0].name, date: exams[0].date, to: '/examinations?q=' + encodeURIComponent(exams[0].name) },
  ].filter(Boolean)
  return <section className="panel detail-panel">
    <PanelHeader title="Campus activity" description="Milestones across the workspace"><span className="activity-heading-icon"><Activity size={17} /></span></PanelHeader>
    {events.length ? <ul className="activity-list">{events.map(({ icon: Icon, title, detail, date, to }) => <li key={title}><Link to={to}>
      <span className="activity-icon"><Icon size={15} /></span><span><strong>{title}</strong><small>{detail} · {formatDate(date)}</small></span>
    </Link></li>)}</ul> : <p className="summary-empty">No campus activity yet.</p>}
  </section>
}

export default function Dashboard({ records }) {
  const today = new Date()
  const academicStart = today.getFullYear() - (today.getMonth() < 6 ? 1 : 0)
  const hour = today.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const { months, weeks, attendance, pendingFees, admissions, exams } = dashboardData(records, today)
  const rate = Number.parseFloat(attendance)
  const active = records.students.filter((student) => student.status === 'Active').length
  const metrics = [
    { title: 'Total students', value: records.students.length, caption: `${active} active`, icon: GraduationCap, tone: 'indigo', to: '/students' },
    { title: 'Total faculty', value: records.faculty.length, caption: 'Teaching staff', icon: UsersRound, tone: 'blue', to: '/faculty' },
    { title: 'Departments', value: records.departments.length, caption: 'Academic departments', icon: Building2, tone: 'violet', to: '/departments' },
    { title: 'Courses', value: records.courses.length, caption: 'Undergraduate programmes', icon: BookOpen, tone: 'teal', to: '/courses' },
    { title: 'Attendance rate', value: Number.isFinite(rate) ? rate : attendance, format: percent, progress: Number.isFinite(rate) ? rate : undefined, caption: 'Across recorded classes', icon: ClipboardCheck, tone: 'green', to: '/attendance' },
    { title: 'Pending fees', value: pendingFees, format: formatMoney, caption: 'Outstanding balance', icon: ReceiptIndianRupee, tone: 'amber', to: '/fees' },
  ]

  return <div className="page dashboard">
    <header className="page-heading dashboard-heading blueprint">
      <div className="blueprint-orbit" aria-hidden="true" />
      <div><span className="welcome-label"><Activity size={14} /> Campus overview</span><h1>{greeting}, Admin.</h1>
        <p>{active} active {active === 1 ? 'student' : 'students'} across {records.departments.length} {records.departments.length === 1 ? 'department' : 'departments'}.</p></div>
      <div className="date-chip"><CalendarDays size={18} /><span><strong>{fullDate.format(today)}</strong><small>Academic year {academicStart}–{String(academicStart + 1).slice(-2)}</small></span></div>
    </header>
    <section aria-label="Campus statistics" className="metric-grid">{metrics.map((metric) => <MetricCard key={metric.title} {...metric} />)}</section>
    <div className="dashboard-grid">
      <ChartPanel title="Student enrollment" description="Monthly enrollments · last six months" data={months} />
      <ChartPanel title="Attendance overview" description="Weekly attendance · last four weeks" data={weeks} attendance />
    </div>
    <div className="dashboard-grid summary-grid">
      <section className="panel summary-panel">
        <PanelHeader title="Recent admissions" description="Latest additions to the student register"><PanelLink to="/students">View students</PanelLink></PanelHeader>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Recent admissions table"><table className="admission-table">
          <thead><tr><th scope="col">Student</th><th scope="col">Department</th><th scope="col">Status</th></tr></thead>
          <tbody>{admissions.map((student) => <tr key={student.id}>
            <td><Link to={'/students?q=' + encodeURIComponent(student.studentId)} className="table-person dashboard-person"><span className="initials" aria-hidden="true">{initials(student.name)}</span><span><strong>{student.name}</strong><small>{student.studentId}</small></span></Link></td>
            <td><Badge value={recordLabel(records, 'departments', student.departmentId)} tone="category" categoryIndex={records.departments.findIndex(({ id }) => id === student.departmentId)} /></td><td><Badge value={student.status} /></td>
          </tr>)}{!admissions.length && <tr><td colSpan={3} className="summary-empty">No admissions found.</td></tr>}</tbody>
        </table></div>
      </section>
      <section className="panel summary-panel">
        <PanelHeader title="Upcoming examinations" description="Next scheduled exams"><PanelLink to="/examinations">View exams</PanelLink></PanelHeader>
        <div className="exam-list">{exams.map((exam) => {
          const day = new Date(exam.date + 'T00:00:00')
          return <Link key={exam.id} className="exam-row" to={'/examinations?q=' + encodeURIComponent(exam.name)}>
            <span className="exam-date" aria-hidden="true"><small>{monthName.format(day)}</small><strong>{monthDay.format(day)}</strong></span>
            <span className="exam-copy"><strong>{exam.name}</strong><small>{recordLabel(records, 'classrooms', exam.classroomId)} · {exam.duration} min</small></span>
            <Badge value="Scheduled" /><span className="sr-only">{formatDate(exam.date)}</span>
          </Link>
        })}{!exams.length && <p className="summary-empty">No upcoming examinations.</p>}</div>
      </section>
    </div>
    <div className="dashboard-details"><CampusActivity records={records} admissions={admissions} exams={exams} /><FeeOverview fees={records.fees} pending={pendingFees} /><AttendanceSummary rows={records.attendance} rate={attendance} /></div>
  </div>
}
