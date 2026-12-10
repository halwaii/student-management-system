import { ArrowUpRight, BarChart3, BookOpen, Check, ChevronRight, IndianRupee } from 'lucide-react'
import { Link } from 'react-router-dom'
import { modules } from '../data/modules'
import { formatDate, formatMoney, initials, recordLabel } from '../utils/records'
import Badge from './Badge'

const features = [
  ['students', 'Student management', 'Keep admissions, profiles, and academic status in one directory.', 'indigo'],
  ['attendance', 'Attendance tracking', 'Take attendance and review participation by subject.', 'green'],
  ['results', 'Academic performance', 'Turn marks into grades and see outcomes at a glance.', 'violet'],
  ['fees', 'Fees management', 'Track payments and see which balances need attention.', 'amber'],
  ['faculty', 'Faculty management', 'Find teaching staff by department and role.', 'blue'],
  ['library', 'Library management', 'Keep book availability and student loans in sync.', 'teal'],
  ['examinations', 'Examination scheduling', 'See upcoming exams and their assigned classrooms.', 'rose'],
  ['dashboard', 'Dashboard analytics', 'Follow enrollment and attendance across the campus.', 'green'],
]

function FeatureVisual({ feature, records, data }) {
  switch (feature) {
    case 'students':
      return <div className="feature-directory">{records.students.slice(0, 3).map((row) => <div key={row.id}>
        <span className="initials">{initials(row.name)}</span><span><strong>{row.name}</strong><small>{recordLabel(records, 'departments', row.departmentId)}</small></span><Badge value={row.status} />
      </div>)}</div>
    case 'attendance':
      return <div className="feature-attendance-preview"><div><strong>{data.attendance}</strong><span>Present across all records</span></div><div className="feature-attendance-days">
        {data.weeks.map((week) => <span key={week.name}><i className={week.Present ? 'is-present' : ''}>{week.Present ? <Check size={15} /> : '–'}</i><small>{week.name}</small></span>)}
      </div></div>
    case 'results':
      return <div className="feature-results-preview">{records.results.slice(0, 3).map((row) => <div key={row.id}><strong>{row.grade}</strong><i><span style={{ width: row.marks + '%' }} /></i><small>{row.marks}/100</small></div>)}</div>
    case 'fees': {
      const paid = records.fees.reduce((sum, row) => sum + row.paid, 0)
      const percentage = 100 * paid / (paid + data.pendingFees)
      return <div className="feature-fees-preview"><span className="feature-fee-icon"><IndianRupee size={18} /></span><div><strong>{formatMoney(data.pendingFees)}</strong><small>Outstanding balance</small></div>
        <div className="feature-fee-meter"><span style={{ width: percentage + '%' }} /></div></div>
    }
    case 'faculty':
      return <div className="feature-faculty-preview"><div>{records.faculty.slice(0, 4).map((row) => <span className="initials" key={row.id}>{initials(row.name.replace(/^(Dr|Prof)\. /, ''))}</span>)}</div><strong>{records.faculty.length} faculty members</strong></div>
    case 'library':
      return <div className="feature-library-preview">{records.library.slice(0, 2).map((row) => <div key={row.id}><BookOpen size={17} /><strong>{row.name}</strong><Badge value={row.availability} /></div>)}</div>
    case 'examinations':
      return <div className="feature-exams">{data.exams.slice(0, 2).map((row) => <div key={row.id}><span>{formatDate(row.date)}</span><strong>{row.name}</strong><ChevronRight size={14} /></div>)}</div>
    default: {
      const max = Math.max(...data.months.map((month) => month.Students), 1)
      return <div className="feature-analytics">{data.months.map((month) => <div key={month.name}><i style={{ height: Math.max(2, 62 * month.Students / max) + 'px' }} /><small>{month.name}</small></div>)}</div>
    }
  }
}

export default function LandingFeatures({ records, data }) {
  return <div className="feature-grid">{features.map(([key, title, description, tone]) => {
    const Icon = modules[key]?.icon ?? BarChart3
    return <Link key={key} className={'feature-card feature-' + key + ' metric-' + tone} to={'/' + key}>
      <div className="feature-card-top"><span className="feature-icon"><Icon size={20} strokeWidth={1.8} /></span><ArrowUpRight size={17} aria-hidden="true" /></div>
      <h3>{title}</h3><p>{description}</p>
      <div className="feature-visual" aria-hidden="true"><FeatureVisual feature={key} records={records} data={data} /></div>
    </Link>
  })}</div>
}
