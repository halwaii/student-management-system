import { useState } from 'react'
import { createSeed } from '../data/seed.js'
import { getSaveError, planDeletion, withCalculatedFields } from '../utils/records.js'

const storageKey = 'campus-desk-records-v1'

function loadRecords() {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved) return JSON.parse(saved)
  } catch {
    // A fresh demo is available when saved data is unreadable.
  }
  const seed = createSeed()
  try {
    localStorage.setItem(storageKey, JSON.stringify(seed))
  } catch {
    // The first attempted change reports when browser storage is unavailable.
  }
  return seed
}

export function useRecords() {
  const [records, setRecords] = useState(loadRecords)

  function persist(next) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      return 'The change could not be saved. Check that browser storage is available.'
    }
    setRecords(next)
    return ''
  }

  function save(key, draft, editingId) {
    const error = getSaveError(key, draft, records, editingId)
    if (error) return error
    const record = withCalculatedFields(key, { ...draft, id: editingId ?? crypto.randomUUID() })
    const rows = editingId
      ? records[key].map((row) => row.id === editingId ? record : row)
      : [record, ...records[key]]
    return persist({ ...records, [key]: rows })
  }

  function remove(key, id) {
    return persist(planDeletion(records, key, id).next)
  }

  return { records, save, remove }
}
