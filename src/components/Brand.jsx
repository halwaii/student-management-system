import { GraduationCap } from 'lucide-react'
import { Link } from 'react-router-dom'

export function BrandMark() {
  return <span className="brand-mark" aria-hidden="true"><GraduationCap size={22} strokeWidth={1.85} /></span>
}

export default function Brand({ to = '/', onClick }) {
  return <Link className="brand" to={to} onClick={onClick} aria-label={to === '/' ? 'CampusDesk home' : 'CampusDesk dashboard'}>
    <BrandMark /><span className="brand-copy">Campus<span>Desk</span></span>
  </Link>
}
