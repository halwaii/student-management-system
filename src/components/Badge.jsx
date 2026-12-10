const tones = {
  Active: 'green', Enrolled: 'green', Paid: 'green', Present: 'green', Pass: 'green', Available: 'green',
  Graduated: 'blue', Completed: 'blue', Issued: 'blue', Occupied: 'blue',
  Partial: 'amber', Pending: 'amber', Maintenance: 'amber', Late: 'amber',
  Absent: 'red', Fail: 'red', Withdrawn: 'red', Unavailable: 'red',
  Inactive: 'slate',
}

export default function Badge({ value, tone }) {
  return <span className={'badge badge-' + (tone ?? tones[value] ?? 'slate')}>{!tone && <i aria-hidden="true" />}{value}</span>
}
