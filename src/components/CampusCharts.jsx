import { useId } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const axis = { fontSize: 11, fill: 'var(--muted)' }
const animation = { isAnimationActive: 'auto', animationDuration: 680, animationEasing: 'ease-out' }

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return <div className="chart-tooltip"><strong>{label}</strong>{payload.map(({ name, value, color }) =>
    <span key={name}><i style={{ background: color }} />{name}<b>{value}</b></span>)}</div>
}

export default function CampusChart({ data, attendance = false, compact = false }) {
  const fillId = 'chart-fill-' + useId()
  return <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 280, height: 120 }}>
    <AreaChart data={data} margin={{ left: compact ? 14 : 0, right: compact ? 16 : 18, top: 10, bottom: 1 }} accessibilityLayer={!compact}>
      <defs><linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0%" stopColor="var(--chart-primary)" stopOpacity={.23} /><stop offset="100%" stopColor="var(--chart-primary)" stopOpacity={.015} />
      </linearGradient></defs>
      <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
      <XAxis dataKey="name" tick={axis} interval={compact ? 0 : 'preserveEnd'} tickLine={false} axisLine={false} tickMargin={8} height={25} />
      <YAxis width={34} hide={compact} tick={axis} allowDecimals={false} tickLine={false} axisLine={false} tickMargin={7} />
      {!compact && <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--chart-secondary)', strokeDasharray: '4 4' }} />}
      <Area {...animation} type="monotone" dataKey={attendance ? 'Present' : 'Students'} name={attendance ? 'Present' : 'Enrollments'} stroke="var(--chart-primary)"
        fill={'url(#' + fillId + ')'} strokeWidth={compact ? 2 : 2.8} dot={!compact && { r: 3, strokeWidth: 1.5, stroke: 'var(--surface)', fill: 'var(--chart-primary)' }} activeDot={{ r: 5 }} />
      {attendance && <Area {...animation} type="monotone" dataKey="Absent" stroke="var(--chart-secondary)" fill="none" strokeWidth={2} strokeDasharray="5 4" />}
    </AreaChart>
  </ResponsiveContainer>
}
