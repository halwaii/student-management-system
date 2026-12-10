import { useEffect, useRef } from 'react'
import { animate, useInView, useReducedMotion } from 'motion/react'

const formatCount = (value) => Math.round(value).toLocaleString('en-IN')

export default function AnimatedNumber({ value, format = formatCount }) {
  const ref = useRef(null)
  const visible = useInView(ref, { once: true })
  const reduced = useReducedMotion()

  useEffect(() => {
    const node = ref.current
    if (reduced) {
      node.textContent = format(value)
      return
    }
    if (!visible) return
    const animation = animate(0, value, { duration: .72, ease: 'easeOut', onUpdate: (next) => { node.textContent = format(next) } })
    return () => animation.stop()
  }, [visible, reduced, value, format])

  return <><span className="sr-only">{format(value)}</span><span ref={ref} aria-hidden="true">{format(reduced ? value : 0)}</span></>
}
