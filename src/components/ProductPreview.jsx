import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, ChevronRight, CircleDot, LayoutDashboard } from 'lucide-react'
import { Link } from 'react-router-dom'
import { dashboardLink, modules } from '../data/modules'
import { cellText, formatMoney, initials } from '../utils/records'
import Badge from './Badge'
import { BrandMark } from './Brand'
import CampusChart from './CampusCharts'

const views = [dashboardLink, ...['students', 'attendance', 'results', 'fees'].map((key) => ({ key, title: modules[key].title, icon: modules[key].icon, path: '/' + key }))]
const columns = { students: ['name', 'departmentId', 'status'], attendance: ['studentId', 'subjectId', 'status'], results: ['studentId', 'marks', 'grade', 'status'], fees: ['studentId', 'paid', 'pending', 'status'] }

function PreviewTable({ active, records }) {
  const fields = columns[active].map((key) => modules[active].columns.find((field) => field.key === key))
  const rows = active === 'attendance' ? records.attendance.slice(-5).reverse() : records[active].slice(0, 5)
  return <div className="preview-table-wrap"><table className="preview-table">
    <thead><tr>{fields.map((field) => <th key={field.key} scope="col">{field.heading ?? field.label}</th>)}</tr></thead>
    <tbody>{rows.map((row) => <tr key={row.id}>{fields.map((field) => {
      const value = cellText(field, row[field.key], records)
      return <td key={field.key}>{field.key === 'status' ? <Badge value={value} /> : field.initials ? <span className="table-person"><span className="initials" aria-hidden="true">{initials(value)}</span>{value}</span> : value}</td>
    })}</tr>)}</tbody>
  </table></div>
}

function Overview({ records, data, hero }) {
  const metrics = [
    { label: 'Total students', value: records.students.length, Icon: modules.students.icon, tone: 'indigo' },
    { label: 'Total faculty', value: records.faculty.length, Icon: modules.faculty.icon, tone: 'blue' },
    { label: 'Attendance rate', value: data.attendance, Icon: modules.attendance.icon, tone: 'green' },
    { label: 'Pending fees', value: formatMoney(data.pendingFees), Icon: modules.fees.icon, tone: 'amber' },
  ]

  return <>
    <div className="preview-metrics">{metrics.slice(0, hero ? 3 : 4).map(({ label, value, Icon, tone }) => <div className={'metric-' + tone} key={label}>
      <span className="preview-metric-icon"><Icon size={15} /></span><span>{label}</span><strong>{value}</strong>
    </div>)}</div>
    <div className="preview-chart-panel"><div><strong>Student enrollment</strong><span><i />Last six months</span></div>
      <div className="preview-chart" aria-label="Student enrollment by month"><CampusChart data={data.months} compact /></div>
    </div>
  </>
}

export function PreviewWindow({ active = 'dashboard', records, data, hero = false }) {
  const view = views.find(({ key }) => key === active)
  return <div className={'preview-window' + (hero ? ' preview-window-hero' : '')}>
    <div className="preview-window-bar"><span className="preview-window-dots" aria-hidden="true"><i /><i /><i /></span><span><CircleDot size={12} /> CampusDesk / {view.title}</span><span className="preview-window-label">Sample data</span></div>
    <div className="preview-workspace">
      <div className="preview-rail" aria-hidden="true"><BrandMark />{views.map(({ key, icon: Icon }) => <span className={key === active ? 'preview-rail-active' : ''} key={key}><Icon size={15} /></span>)}</div>
      <div className="preview-content">
        <div className="preview-page-heading"><div><span>Workspace <ChevronRight size={10} aria-hidden="true" /> {view.title}</span><strong>{active === 'dashboard' ? 'Campus overview' : view.title}</strong></div><view.icon size={19} /></div>
        {active === 'dashboard' ? <Overview records={records} data={data} hero={hero} /> : <PreviewTable active={active} records={records} />}
      </div>
    </div>
  </div>
}

export default function ProductShowcase({ records, data }) {
  const [active, setActive] = useState('dashboard')
  const reduced = useReducedMotion()
  const view = views.find(({ key }) => key === active)

  function selectWithKeys(event, index) {
    const steps = { ArrowRight: (index + 1) % views.length, ArrowLeft: (index + views.length - 1) % views.length, Home: 0, End: views.length - 1 }
    if (!Object.hasOwn(steps, event.key)) return
    event.preventDefault()
    const next = views[steps[event.key]].key
    setActive(next)
    document.getElementById('preview-tab-' + next)?.focus()
  }

  return <div className="showcase-frame blueprint">
    <div className="showcase-toolbar"><div className="showcase-tabs" role="tablist" aria-label="Product previews">
      {views.map(({ key, title, icon: Icon }, index) => <button key={key} type="button" role="tab" id={'preview-tab-' + key} aria-selected={active === key}
        aria-controls="showcase-panel" tabIndex={active === key ? 0 : -1} onClick={() => setActive(key)} onKeyDown={(event) => selectWithKeys(event, index)}>
        <Icon size={16} />{key === 'dashboard' ? 'Dashboard' : title}
      </button>)}
    </div><Link to={view.path} className="showcase-link">Open {active === 'dashboard' ? 'dashboard' : view.title.toLowerCase()} <ArrowUpRight size={15} /></Link></div>
    <div role="tabpanel" id="showcase-panel" aria-labelledby={'preview-tab-' + active} tabIndex={0} className="showcase-panel">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={active} initial={{ opacity: 0, y: reduced ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -5 }} transition={{ duration: reduced ? 0 : .16 }}>
          <PreviewWindow active={active} records={records} data={data} />
        </motion.div>
      </AnimatePresence>
    </div>
  </div>
}
