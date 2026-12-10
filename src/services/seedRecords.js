import { createSeed } from '../data/seed.js'
import { planDeletion, withCalculatedFields } from '../utils/records.js'

const storageKey = 'campus-desk-records-v1'

function persist(records) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(records))
    return records
  } catch {
    throw new Error('The change could not be saved. Check that browser storage is available.')
  }
}

export const seedRecords = {
  load() {
    const seed = createSeed()
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey))
      if (saved && Object.keys(seed).every((key) => Array.isArray(saved[key]))) return saved
      localStorage.setItem(storageKey, JSON.stringify(seed))
    } catch {
      // The demo is still readable when storage is unavailable.
    }
    return seed
  },
  save(records, key, draft, id) {
    const record = withCalculatedFields(key, { ...draft, id: id ?? crypto.randomUUID() })
    const rows = id ? records[key].map((row) => row.id === id ? record : row) : [record, ...records[key]]
    return persist({ ...records, [key]: rows })
  },
  remove(records, key, id) {
    return persist(planDeletion(records, key, id).next)
  },
}
