const tones = {
  Active: 'green', Enrolled: 'green', Paid: 'green', Present: 'green', Pass: 'green', Available: 'green',
  Graduated: 'blue', Completed: 'blue', Issued: 'blue', Occupied: 'blue',
  Partial: 'amber', Pending: 'amber', Maintenance: 'amber',
  Absent: 'red', Fail: 'red', Withdrawn: 'red',
  Inactive: 'slate',
}

export default function Badge({ value }) {
  return <span className={'badge badge-' + (tones[value] ?? 'slate')}><i />{value}</span>
}
