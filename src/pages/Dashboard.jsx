import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, BookOpen, Building2, CalendarDays, ClipboardCheck, GraduationCap, ReceiptIndianRupee, UsersRound,
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import Badge from '../components/Badge'
import { dashboardData, formatDate, formatMoney, initials, recordLabel } from '../utils/records'

const axisStyle = { fontSize: 12, fill: 'var(--muted)' }
const chartGreen = 'var(--chart-primary)'
const chartGreenSecondary = 'var(--chart-secondary)'
const tooltipStyle = { background: 'var(--elevated)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12, padding: '8px 12px', boxShadow: 'var(--shadow-raised)' }
const chartMotion = { isAnimationActive: 'auto', animationDuration: 220, animationEasing: 'ease-out' }

function MetricCard({ title, value, caption, icon: Icon, tone, to }) {
  return (
    <Link to={to} className={'panel metric-card metric-' + tone}>
      <span className="metric-top"><span className="metric-icon"><Icon size={20} strokeWidth={1.85} aria-hidden="true" /></span><ArrowUpRight className="metric-arrow" size={15} aria-hidden="true" /></span>
      <span className="metric-label">{title}</span>
      <strong>{value}</strong>
      <small>{caption}</small>
    </Link>
  )
}

function ChartPanel({ title, description, legend, children }) {
  return (
    <section className="panel chart-panel">
      <div className="panel-heading">
        <div><h2>{title}</h2><p>{description}</p></div>
        {legend}
      </div>
      <div className="chart-body">
        <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 320, height: 200 }}>
          {children}
        </ResponsiveContainer>
      </div>
    </section>
  )
}

function PanelLink({ to, children }) {
  return <Link className="panel-link" to={to}>{children}<ArrowRight size={15} /></Link>
}

export default function Dashboard({ records }) {
  const today = new Date()
  const month = today.getMonth()
  const academicStart = today.getFullYear() - (month < 6 ? 1 : 0)
  const dateLabel = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  const monthDay = new Intl.DateTimeFormat('en-IN', { day: '2-digit' })
  const monthName = new Intl.DateTimeFormat('en-IN', { month: 'short' })
  const { months, weeks, attendance, pendingFees, admissions, exams } = dashboardData(records, today)
  const metrics = [
    { title: 'Total students', value: records.students.length, caption: 'Student records', icon: GraduationCap, tone: 'indigo', to: '/students' },
    { title: 'Total faculty', value: records.faculty.length, caption: 'Teaching staff', icon: UsersRound, tone: 'blue', to: '/faculty' },
    { title: 'Total departments', value: records.departments.length, caption: 'Academic departments', icon: Building2, tone: 'violet', to: '/departments' },
    { title: 'Total courses', value: records.courses.length, caption: 'Undergraduate programmes', icon: BookOpen, tone: 'teal', to: '/courses' },
    { title: 'Attendance rate', value: attendance, caption: 'Across recorded classes', icon: ClipboardCheck, tone: 'green', to: '/attendance' },
    { title: 'Pending fees', value: formatMoney(pendingFees), caption: 'Outstanding balance', icon: ReceiptIndianRupee, tone: 'amber', to: '/fees' },
  ]

  return (
    <div className="page dashboard">
      <header className="page-heading dashboard-heading">
        <div>
          <h1>Dashboard overview</h1>
          <p>Track student records, academic activity, and campus operations.</p>
        </div>
        <div className="date-chip"><CalendarDays size={17} /><span><strong>{dateLabel.format(today)}</strong><small>Academic year {academicStart}?{String(academicStart + 1).slice(-2)}</small></span></div>
      </header>

      <section aria-label="College statistics" className="metric-grid">
        {metrics.map((metric) => <MetricCard key={metric.title} {...metric} />)}
      </section>

      <div className="dashboard-grid">
        <ChartPanel title="Student enrollment" description="Monthly enrollments over the last six months"
          legend={<span className="chart-legend"><i />Enrollments</span>}>
          <AreaChart data={months} margin={{ top: 12, right: 15, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
            <XAxis dataKey="name" tick={axisStyle} tickLine={false} axisLine={false} tickMargin={10} />
            <YAxis width={34} tick={axisStyle} allowDecimals={false} tickLine={false} axisLine={false} tickMargin={7} />
            <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: 'var(--text)' }} />
            <Area {...chartMotion} type="monotone" dataKey="Students" name="Enrollments" stroke={chartGreen} fill={chartGreen} fillOpacity={0.14} strokeWidth={3}
              dot={{ r: 3.5, fill: chartGreen, stroke: 'var(--surface)', strokeWidth: 1.5 }} activeDot={{ r: 5 }} />
          </AreaChart>
        </ChartPanel>
        <ChartPanel title="Attendance overview" description="Weekly attendance records over the last four weeks"
          legend={<span className="chart-legend"><i />Present<i className="legend-absent" />Absent</span>}>
          <LineChart data={weeks} margin={{ top: 12, right: 14, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
            <XAxis dataKey="name" tick={axisStyle} tickLine={false} axisLine={false} tickMargin={10} />
            <YAxis width={34} tick={axisStyle} allowDecimals={false} tickLine={false} axisLine={false} tickMargin={7} />
            <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: 'var(--text)' }} cursor={{ stroke: 'var(--chart-secondary)', strokeDasharray: '4 4' }} />
            <Line {...chartMotion} type="monotone" dataKey="Present" stroke={chartGreen} strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 5 }} />
            <Line {...chartMotion} type="monotone" dataKey="Absent" stroke={chartGreenSecondary} strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} />
          </LineChart>
        </ChartPanel>
      </div>

      <div className="dashboard-grid summary-grid">
        <section className="panel summary-panel">
          <div className="panel-heading"><div><h2>Recent admissions</h2><p>Latest additions to the student register</p></div><PanelLink to="/students">View students</PanelLink></div>
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Recent admissions table">
            <table className="admission-table">
              <thead><tr><th scope="col">Student</th><th scope="col">Department</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {admissions.map((student) => (
                  <tr key={student.id}>
                    <td><Link to={'/students?q=' + encodeURIComponent(student.studentId)} className="table-person dashboard-person">
                      <span className="initials" aria-hidden="true">{initials(student.name)}</span><span><strong>{student.name}</strong><small>{student.studentId}</small></span>
                    </Link></td>
                    <td><Badge value={recordLabel(records, 'departments', student.departmentId)} tone="department" /></td>
                    <td><Badge value={student.status} /></td>
                  </tr>
                ))}
                {!admissions.length && <tr><td colSpan={3} className="summary-empty">No admissions found.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <section className="panel summary-panel">
          <div className="panel-heading"><div><h2>Upcoming examinations</h2><p>Next scheduled exams</p></div><PanelLink to="/examinations">View exams</PanelLink></div>
          <div className="exam-list">
            {exams.map((exam) => {
              const day = new Date(exam.date + 'T00:00:00')
              return (
                <Link key={exam.id} className="exam-row" to={'/examinations?q=' + encodeURIComponent(exam.name)}>
                  <span className="exam-date"><small>{monthName.format(day)}</small><strong>{monthDay.format(day)}</strong></span>
                  <span className="exam-copy"><strong>{exam.name}</strong><small>{recordLabel(records, 'classrooms', exam.classroomId)} ? {exam.duration} min</small></span>
                  <ArrowRight size={16} />
                  <span className="sr-only">{formatDate(exam.date)}</span>
                </Link>
              )
            })}
            {!exams.length && <p className="summary-empty">No upcoming examinations.</p>}
          </div>
        </section>
      </div>
    </div>
  )
}
