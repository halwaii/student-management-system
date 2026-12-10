import { modules } from '../data/modules.js'

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const displayDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export const formatMoney = (value) => currency.format(value)
export const formatDate = (value) => displayDate.format(new Date(value + 'T00:00:00'))
export const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()

export function dateKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return [date.getFullYear(), month, day].join('-')
}

export function shiftDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function withCalculatedFields(moduleKey, record) {
  if (moduleKey === 'fees') {
    const pending = record.total - record.paid
    const status = pending === 0 ? 'Paid' : record.paid === 0 ? 'Pending' : 'Partial'
    return { ...record, pending, status }
  }
  if (moduleKey === 'results') {
    const thresholds = [[90, 'O'], [80, 'A+'], [70, 'A'], [60, 'B+'], [50, 'B'], [40, 'C']]
    const grade = thresholds.find(([minimum]) => record.marks >= minimum)?.[1] ?? 'F'
    return { ...record, grade, status: grade === 'F' ? 'Fail' : 'Pass' }
  }
  if (moduleKey === 'library') {
    return { ...record, availability: record.studentId ? 'Issued' : 'Available' }
  }
  return record
}

export function recordLabel(records, source, id) {
  return records[source].find((record) => record.id === id)?.name ?? ''
}

export function cellText(field, value, records) {
  if (value === '' || value == null) return '?'
  if (field.source) return recordLabel(records, field.source, value) || '?'
  if (field.money) return formatMoney(value)
  if (field.type === 'date') return formatDate(value)
  if (field.unit) return value + ' ' + field.unit
  return String(value)
}

export function getSaveError(moduleKey, record, records, editingId) {
  for (const field of modules[moduleKey].fields) {
    const value = record[field.key]
    if (!field.optional && (value === '' || value == null)) return 'Enter a value for ' + field.label.toLowerCase() + '.'
    if (field.source && value && !recordLabel(records, field.source, value)) {
      return 'Choose an existing ' + field.label.toLowerCase() + '.'
    }
    if (field.unique && records[moduleKey].some((row) =>
      row.id !== editingId && row[field.key].toLowerCase() === value.toLowerCase()
    )) return field.label + ' already exists.'
  }
  if (moduleKey === 'fees' && record.paid > record.total) return 'Paid amount cannot exceed total fees.'
  return ''
}

export function planDeletion(records, key, id) {
  const removed = new Map()
  const released = new Set()

  function visit(targetKey, targetId) {
    const ids = removed.get(targetKey) ?? new Set()
    if (ids.has(targetId)) return
    ids.add(targetId)
    removed.set(targetKey, ids)
    for (const [dependentKey, config] of Object.entries(modules)) {
      for (const field of config.fields.filter((field) => field.source === targetKey)) {
        for (const record of records[dependentKey].filter((row) => row[field.key] === targetId)) {
          if (dependentKey === 'library') released.add(record.id)
          else visit(dependentKey, record.id)
        }
      }
    }
  }

  visit(key, id)
  const next = Object.fromEntries(Object.entries(records).map(([moduleKey, rows]) => [
    moduleKey,
    rows.filter((row) => !removed.get(moduleKey)?.has(row.id)).map((row) =>
      moduleKey === 'library' && released.has(row.id)
        ? withCalculatedFields('library', { ...row, studentId: '' })
        : row
    ),
  ]))
  const linkedCount = [...removed.values()].reduce((sum, ids) => sum + ids.size, 0) - 1
  return { next, linkedCount, releasedCount: released.size }
}

export function upcomingExams(records, today = dateKey()) {
  return records.examinations.filter((exam) => exam.date >= today).sort((a, b) => a.date.localeCompare(b.date))
}

export function dashboardData(records, now = new Date()) {
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'short' })
  const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })
  const months = Array.from({ length: 6 }, (_, index) => {
    const start = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1)
    return {
      name: monthLabel.format(start),
      Students: records.enrollment.filter((row) =>
        row.date >= dateKey(start) && row.date < dateKey(end) && row.date <= dateKey(now) && row.status !== 'Withdrawn'
      ).length,
    }
  })
  const weeks = Array.from({ length: 4 }, (_, index) => {
    const start = shiftDays(now, -27 + index * 7)
    const end = shiftDays(start, 7)
    const rows = records.attendance.filter((row) => row.date >= dateKey(start) && row.date < dateKey(end))
    return { name: shortDate.format(start), Present: rows.filter((row) => row.status === 'Present').length, Absent: rows.filter((row) => row.status === 'Absent').length }
  })
  const present = records.attendance.filter((row) => row.status === 'Present').length
  return {
    months,
    weeks,
    attendance: records.attendance.length ? (100 * present / records.attendance.length).toFixed(1) + '%' : '?',
    pendingFees: records.fees.reduce((total, row) => total + row.pending, 0),
    admissions: [...records.students].sort((a, b) => b.admissionDate.localeCompare(a.admissionDate)).slice(0, 4),
    exams: upcomingExams(records, dateKey(now)).slice(0, 4),
  }
}
