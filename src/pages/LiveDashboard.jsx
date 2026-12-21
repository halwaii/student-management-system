import { Link } from 'react-router-dom'
import { ClipboardCheck, ReceiptIndianRupee } from 'lucide-react'
import { campusModules } from '../data/campusModules'
import { ChartPanel, MetricCard } from './Dashboard'
import { formatMoney, formatDate } from '../utils/records'
import { PageState } from '../components/PageState'

export default function LiveDashboard({ summary: { data, error }, retry }) {
  if (error) return <PageState role="alert" title="Dashboard unavailable" description={error}><button onClick={retry}>Retry</button></PageState>
  if (!data) return <PageState role="status" title="Loading campus statistics" />
  const rate = data.counts.attendance ? (100 * data.present / data.counts.attendance).toFixed(1) + '%' : '—'
  return <section className="page dashboard">
    <header className="page-heading dashboard-heading blueprint"><h1>Campus overview</h1></header>
    <div className="metric-grid">
      {Object.entries(campusModules).map(([key, config]) => <MetricCard key={key} title={config.title}
        icon={config.icon} to={'/' + key} value={data.counts[key]} tone="indigo" />)}
      <MetricCard title="Collected fees" value={data.paidFees} format={formatMoney} icon={ReceiptIndianRupee} to="/fees" tone="green" />
      <MetricCard title="Outstanding fees" value={data.pendingFees} format={formatMoney} icon={ReceiptIndianRupee} to="/fees" tone="amber" />
      <MetricCard title="Attendance rate" value={rate} icon={ClipboardCheck} to="/attendance" tone="green" />
    </div>
    <div className="dashboard-grid">
      <ChartPanel title="Student enrollment" description="Last six months" data={data.months} />
      <ChartPanel title="Attendance overview" description="Last four weeks" data={data.weeks} attendance />
    </div>
    <div className="dashboard-grid summary-grid">
    <section className="panel summary-panel"><div className="panel-heading"><h2>Latest student records</h2></div>
      {data.latestStudents.map(student => <Link className="exam-row" key={student.id} to={'/students?q=' + encodeURIComponent(student.name)}>{student.name} · {student.department}</Link>)}
      {!data.latestStudents.length && <p className="summary-empty">No students recorded.</p>}
    </section>
    <section className="panel summary-panel"><div className="panel-heading"><h2>Upcoming examinations</h2></div>
      {data.examinations.map(exam => <Link className="exam-row" key={exam.id} to={'/examinations?q=' + encodeURIComponent(exam.name)}>{exam.name} · {formatDate(exam.exam_date)}</Link>)}
      {!data.examinations.length && <p className="summary-empty">No upcoming examinations.</p>}
    </section></div>
  </section>
}
