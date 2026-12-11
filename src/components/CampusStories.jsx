import { useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react'
import { ArrowRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { modules } from '../data/modules'
import { BrandMark } from './Brand'
import CampusDemo from './CampusDemo'

const events = [
  ['09:00 AM', 'Student attendance recorded', 'attendance', 'green'],
  ['10:30 AM', 'New student enrolled', 'students', 'blue'],
  ['12:00 PM', 'Fee payment processed', 'fees', 'amber'],
  ['02:00 PM', 'Library book issued', 'library', 'orange'],
  ['04:00 PM', 'Examination results published', 'results', 'violet'],
]

export function CampusDay({ records, data }) {
  const ref = useRef(null)
  const visible = useInView(ref, { amount: 'some' })
  const reduced = useReducedMotion()
  const [active, setActive] = useState(0)
  const [manual, setManual] = useState(false)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 65%', 'end 38%'] })
  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    if (!manual && !reduced) setActive(Math.min(events.length - 1, Math.floor(value * events.length)))
  })
  const [time, title, feature, tone] = events[active]
  return <div ref={ref} className="campus-day" data-playing={visible}>
    <ol className="day-events" style={{ '--day-progress': active / (events.length - 1) }}>
      {events.map(([hour, label, key, color], index) => {
        const Icon = modules[key].icon
        return <li key={key} style={{ '--delay': index * .08 + 's' }}>
          <button type="button" aria-current={active === index ? 'step' : undefined} aria-controls="day-preview"
            className={'day-event metric-' + color} onClick={() => { setManual(true); setActive(index) }}>
            <span className="day-icon"><Icon size={17} /></span><span><time>{hour}</time><strong>{label}</strong></span><ArrowRight size={15} />
          </button>
        </li>
      })}
    </ol>
    <div id="day-preview" className={'day-preview blueprint metric-' + tone} aria-label="Selected campus workflow">
      <div className="day-preview-meta"><span>Workflow preview</span><span>{time}</span></div>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div key={feature} className="day-preview-content" initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .21 }}>
          <h3>{title}</h3><CampusDemo feature={feature} records={records} data={data} story />
        </motion.div>
      </AnimatePresence>
      <span className="day-preview-footer"><Check size={14} /> Illustrative workflow</span>
    </div>
  </div>
}
const modulesMap = [
  ['students', 'blue', 18, 17], ['faculty', 'cyan', 50, 17], ['attendance', 'green', 82, 17],
  ['fees', 'amber', 18, 50], ['courses', 'teal', 82, 50],
  ['results', 'violet', 18, 83], ['library', 'orange', 50, 83], ['examinations', 'rose', 82, 83],
]

export function CampusConnections() {
  const ref = useRef(null)
  const visible = useInView(ref, { amount: .12 })
  const [selected, setSelected] = useState('students')
  const [hovered, setHovered] = useState(null)
  const active = hovered ?? selected
  const current = modulesMap.find(([key]) => key === selected)
  const config = modules[selected]

  return <div ref={ref} className="campus-connections" data-playing={visible}>
    <div className="connections-map blueprint">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {modulesMap.map(([key, tone, x, y], index) => {
          const path = 'M50 50 Q' + ((x + 50) / 2) + ' ' + y + ' ' + x + ' ' + y
          return <g key={key} className={'metric-' + tone} data-active={key === active} style={{ '--delay': index * .06 + 's' }}>
            <path d={path} className="connection-wire" />
            <path d={path} className="connection-pulse" pathLength="1" />
          </g>
        })}
      </svg>
      <div className="connections-hub"><BrandMark /><strong>CampusDesk</strong></div>
      {modulesMap.map(([key, tone, x, y], index) => {
        const { icon: Icon, title } = modules[key]
        return <button key={key} type="button" className={'connection-node metric-' + tone} aria-pressed={key === selected} aria-controls="connection-details"
          data-active={key === active} style={{ left: x + '%', top: y + '%', '--delay': index * .07 + 's' }}
          onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(key) }} onPointerLeave={() => setHovered(null)}
          onFocus={() => setHovered(key)} onBlur={() => setHovered(null)} onClick={() => setSelected(key)}>
          <Icon size={18} aria-hidden="true" /><span>{title}</span>
        </button>
      })}
    </div>
    <div className={'connection-details metric-' + current[1]} id="connection-details">
      <span className="feature-icon"><config.icon size={21} /></span><div><h3>{config.title}</h3><p>{config.description}</p></div>
      <Link to={'/' + selected} className="panel-link">Open {config.title.toLowerCase()} <ArrowRight size={15} /></Link>
    </div>
  </div>
}

