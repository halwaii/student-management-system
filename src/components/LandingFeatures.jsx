import { useRef } from 'react'
import { motion, useInView, useReducedMotion } from 'motion/react'
import { ArrowUpRight, BarChart3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { modules } from '../data/modules'
import CampusDemo from './CampusDemo'

const features = [
  ['students', 'Student management', 'Keep admissions, profiles, and academic status in one directory.', 'blue'],
  ['attendance', 'Attendance tracking', 'Take attendance and review participation by subject.', 'green'],
  ['results', 'Academic performance', 'Track marks, grades, and outcomes.', 'violet'],
  ['fees', 'Fees management', 'Record payments and follow outstanding balances.', 'amber'],
  ['faculty', 'Faculty management', 'Find teaching staff by department and role.', 'cyan'],
  ['library', 'Library management', 'Manage book availability and student loans.', 'orange'],
  ['examinations', 'Examination scheduling', 'Plan exams and assign classrooms.', 'rose'],
  ['dashboard', 'Dashboard analytics', 'Follow enrollment and attendance across campus.', 'teal'],
]

function FeatureCard({ feature, records, data, index }) {
  const [key, title, description, tone] = feature
  const ref = useRef(null)
  const visible = useInView(ref, { amount: .18 })
  const entered = useInView(ref, { amount: .18, once: true })
  const reduced = useReducedMotion()
  const Icon = modules[key]?.icon ?? BarChart3

  function spotlight(event) {
    if (reduced || event.pointerType !== 'mouse') return
    const box = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--spot-x', (event.clientX - box.left) + 'px')
    event.currentTarget.style.setProperty('--spot-y', (event.clientY - box.top) + 'px')
  }

  return <motion.article ref={ref} className={'feature-card feature-' + key + ' metric-' + tone}
    data-playing={visible} data-entered={entered} style={{ '--enter-delay': (index % 3 * .065) + 's' }}
    onPointerMove={spotlight} whileHover={reduced ? undefined : { y: -4 }} transition={{ type: 'spring', stiffness: 370, damping: 28 }}>
    <div className="feature-card-top"><span className="feature-icon"><Icon size={20} strokeWidth={1.8} aria-hidden="true" /></span>
      <motion.span whileTap={reduced ? undefined : { scale: .88 }} transition={{ type: 'spring', stiffness: 480, damping: 25 }}>
        <Link className="feature-open" to={'/' + key} aria-label={'Open ' + title.toLowerCase()}><ArrowUpRight size={18} /></Link>
      </motion.span>
    </div>
    <h3>{title}</h3><p>{description}</p>
    <div className="feature-visual"><CampusDemo feature={key} records={records} data={data} /></div>
  </motion.article>
}

export default function LandingFeatures({ records, data }) {
  return <div className="feature-grid">{features.map((feature, index) => <FeatureCard key={feature[0]} feature={feature} index={index} records={records} data={data} />)}</div>
}
