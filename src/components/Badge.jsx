const tones = {
  Active: 'green', Enrolled: 'green', Paid: 'green', Present: 'green', Pass: 'green', Available: 'green',
  Graduated: 'blue', Completed: 'blue', Issued: 'blue', Occupied: 'blue', Scheduled: 'blue', Upcoming: 'blue',
  Partial: 'amber', Pending: 'amber', Maintenance: 'amber', Late: 'amber',
  Absent: 'red', Fail: 'red', Failed: 'red', Withdrawn: 'red', Unavailable: 'red', Overdue: 'red',
  Inactive: 'slate',
}

const categoryTones = ['category-indigo', 'category-teal', 'category-rose', 'category-blue', 'category-amber', 'category-violet']

function categoryTone(value, index) {
  const key = index >= 0 ? index : [...value].reduce((total, character) => (Math.imul(total, 31) + character.codePointAt(0)) >>> 0, 0)
  return categoryTones[key % categoryTones.length]
}

export default function Badge({ value, tone, categoryIndex = -1 }) {
  const colour = tone === 'category' ? categoryTone(value, categoryIndex) : tone ?? tones[value] ?? 'slate'
  return <span className={'badge badge-' + colour}>{!tone && <i aria-hidden="true" />}{value}</span>
}
