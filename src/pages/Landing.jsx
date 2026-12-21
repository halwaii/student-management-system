import { seedEnabled } from '../config/api'
import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import { ArrowDown, ArrowRight, ArrowUpRight, BarChart3, ClipboardCheck, Github, GraduationCap, Menu, Sparkles, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import Brand from '../components/Brand'
import { CampusConnections, CampusDay } from '../components/CampusStories'
import LandingFeatures from '../components/LandingFeatures'
import ProductShowcase, { PreviewWindow } from '../components/ProductPreview'
import { ThemeSelector } from '../components/Theme'
import { modules } from '../data/modules'
import { createSeed } from '../data/seed'
import { dashboardData } from '../utils/records'
import '@fontsource/instrument-serif/latin-400-italic.css'
import './landing.css'
import './campus-demos.css'

const links = seedEnabled ? [['home', 'Home'], ['features', 'Features'], ['product', 'Product preview'], ['about', 'About']] : [['home', 'Home'], ['connected-modules', 'Modules'], ['about', 'About']]
const repository = 'https://github.com/halwaii/student-management-system'
const steps = [
  { icon: GraduationCap, title: 'Manage student records', description: 'Add student profiles and connect them to courses and departments.', tone: 'indigo' },
  { icon: ClipboardCheck, title: 'Monitor academic activities', description: 'Record attendance and results, and coordinate examinations.', tone: 'blue' },
  { icon: BarChart3, title: 'Gain actionable insights', description: 'Review enrollment, attendance, and outstanding fees from the dashboard.', tone: 'green' },
]

function LandingNav() {
  const [active, setActive] = useState('home')
  const [elevated, setElevated] = useState(false)
  const [open, setOpen] = useState(false)
  const toggle = useRef(null)
  const menu = useRef(null)

  useEffect(() => {
    let frame = 0
    function update() {
      const threshold = Math.min(200, window.innerHeight * .35)
      const current = [...links].reverse().find(([id]) => document.getElementById(id)?.getBoundingClientRect().top <= threshold)
      setActive(current?.[0] ?? 'home')
      setElevated(window.scrollY > 10)
    }
    function schedule() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    const target = document.getElementById(window.location.hash.slice(1))
    if (target) target.scrollIntoView({ behavior: 'instant' })
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    menu.current.querySelector('a')?.focus()
    function dismiss(event) {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    document.addEventListener('keydown', dismiss)
    return () => document.removeEventListener('keydown', dismiss)
  }, [open])

  return <header className="site-header" data-elevated={elevated}>
    <div className="site-container site-nav">
      <Brand onClick={() => setOpen(false)} />
      <nav ref={menu} id="public-navigation" className="site-links" aria-label="Public navigation" data-open={open}>
        {links.map(([id, label]) => <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined} onClick={() => setOpen(false)}>{label}</a>)}
        <div className="site-menu-theme"><ThemeSelector /></div>
        <Link className="button button-primary mobile-launch" to="/dashboard">Launch Dashboard <ArrowUpRight size={16} /></Link>
      </nav>
      <div className="site-actions">
        <ThemeSelector />
        <Link className="button button-secondary site-launch" to="/dashboard">Launch Dashboard <ArrowUpRight size={15} /></Link>
        <Link className="button button-primary site-sign-in" to="/login">Sign in</Link>
        <button ref={toggle} type="button" className="icon-button site-menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="public-navigation" onClick={() => setOpen(!open)}>{open ? <X size={22} /> : <Menu size={22} />}</button>
      </div>
    </div>
  </header>
}

function Reveal({ children, className }) {
  const ref = useRef(null)
  const visible = useInView(ref, { once: true })
  return <div ref={ref} className={[className, visible && 'section-revealed'].filter(Boolean).join(' ')}>{children}</div>
}

function SectionHeading({ label, children, description }) {
  return <header className="section-heading"><span className="section-kicker">{label}</span><h2>{children}</h2>{description && <p>{description}</p>}</header>
}

function Hero({ records, data }) {
  const stage = useRef(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: stage, offset: ['start 20%', 'end start'] })
  const offset = useTransform(scrollYProgress, [0, 1], [0, 21])
  const translate = useSpring(offset, { stiffness: 200, damping: 34 })
  return <section id="home" className="site-container landing-hero">
    <div className="hero-copy">
      <span className="hero-badge hero-enter"><Sparkles size={15} /> {records ? 'Interactive demo available' : 'Campus workspace'}</span>
      <h1 className="hero-enter">Campus<br /> management,<br /> <em>reimagined.</em></h1>
      <p className="hero-enter">Bring student records, academics, attendance, and fees together in one workspace for campus administration.</p>
      <div className="hero-actions hero-enter">
        <Link to="/dashboard" className="button button-primary">Explore Dashboard <ArrowUpRight size={18} /></Link>
        <a href={records ? "#features" : "#connected-modules"} className="button button-secondary">Discover Features <ArrowDown size={16} /></a>
      </div>
    </div>
    <div className="hero-stage blueprint hero-enter" ref={stage}>
      <div className="blueprint-orbit" aria-hidden="true" />
      {records ? <><div className="stage-caption"><span><i /> Interactive workspace</span><span>CampusDesk demo</span></div>
      <motion.div className="hero-preview" style={{ y: reduced ? 0 : translate }}><PreviewWindow records={records} data={data} hero /></motion.div>
      <div className="hero-float float-students"><span className="metric-indigo"><GraduationCap size={17} /></span><div><strong>{records.students.length}</strong><small>Student records</small></div></div>
      <div className="hero-float float-attendance"><span className="metric-green"><ClipboardCheck size={17} /></span><div><strong>{data.attendance}</strong><small>Attendance rate</small></div></div></> : <div className="panel p-6"><GraduationCap size={32} /><h2>Student and staff access</h2><Link className="button button-primary" to="/login">Sign in to CampusDesk</Link></div>}
    </div>
  </section>
}

export default function Landing() {
  const landing = useRef(null)
  const [records] = useState(() => seedEnabled ? createSeed() : null)
  const data = records ? dashboardData(records) : null
  useEffect(() => {
    const node = landing.current
    const update = () => { node.dataset.backgroundTab = String(document.hidden) }
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])

  return <div ref={landing} className="landing">
    <a className="skip-link" href="#public-content">Skip to content</a><LandingNav />
    <main id="public-content" tabIndex={-1}>
      <Hero records={records} data={data} />
      {records && <><section id="features" className="site-container landing-section">
        <Reveal><SectionHeading label="Features" description="See how everyday tasks work with sample records, then open a module to explore it.">Run the whole campus.</SectionHeading></Reveal>
        <LandingFeatures records={records} data={data} />
      </section>
      <section id="product" className="product-section">
        <div className="site-container landing-section"><Reveal><SectionHeading label="Product preview" description="Switch between views to explore CampusDesk with sample records.">Take a look around.</SectionHeading></Reveal>
          <Reveal><ProductShowcase records={records} data={data} /></Reveal></div>
      </section>
      <section id="campus-day" className="site-container landing-section">
        <Reveal><SectionHeading label="Sample workflow" description="Follow a campus day or choose a time to see the task up close.">A day on your campus.</SectionHeading></Reveal>
        <CampusDay records={records} data={data} />
      </section>
      </>}<section id="connected-modules" className="connections-section">
        <div className="site-container landing-section">
          <Reveal><SectionHeading label="One workspace" description="Select a module to see what you can manage from CampusDesk.">Everything connected. Nothing complicated.</SectionHeading></Reveal>
          <CampusConnections />
        </div>
      </section>
      <section id="about" className="site-container landing-section about-section">
        <Reveal><SectionHeading label="How it works">From records to insights.</SectionHeading></Reveal>
        <Reveal className="step-grid">{steps.map(({ icon: Icon, title, description, tone }) => <article key={title} className={'step-card metric-' + tone}>
          <span className="step-icon"><Icon size={24} /></span><h3>{title}</h3><p>{description}</p>
        </article>)}</Reveal>
      </section>
      <section className="site-container closing-section">
        <Reveal className="closing-cta blueprint"><div className="blueprint-orbit" aria-hidden="true" /><div><h2>See your campus <em>in one place.</em></h2><p>Open the workspace and explore all {Object.keys(modules).length} management modules.</p></div>
          <Link className="button" to="/dashboard">Launch Dashboard <ArrowUpRight size={18} /></Link></Reveal>
      </section>
    </main>
    <footer className="site-footer"><div className="site-container footer-inner">
      <div><Brand /><p>A student management project for campus administration.</p></div>
      <nav aria-label="Footer navigation"><a href={seedEnabled ? "#features" : "#connected-modules"}>Features</a><a href={seedEnabled ? "#product" : "#connected-modules"}>Product preview</a><a href={seedEnabled ? "#campus-day" : "#about"}>Sample workflow</a><a href="#connected-modules">Modules</a><Link to="/dashboard">Dashboard <ArrowRight size={14} /></Link><Link to="/login">Sign in</Link><a href={repository}><Github size={17} /> GitHub repository</a></nav>
    </div></footer>
  </div>
}
