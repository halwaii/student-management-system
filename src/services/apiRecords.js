import { endpoints, personalWorkspace } from '../config/api.js'
import { modules } from '../data/modules.js'
import { withCalculatedFields } from '../utils/records.js'
import { request as apiRequest } from './apiClient.js'
import { authenticatedRequest, getUser } from './authSession.js'

function request(endpoint, options) {
  return getUser() ? authenticatedRequest(endpoint, options) : apiRequest(endpoint, options)
}

export function normalizeRecords(payload) {
  return Object.fromEntries(Object.entries(modules).map(([key, config]) => {
    const rows = payload?.records?.[key]
    if (!Array.isArray(rows)) throw new Error('The backend returned an incomplete records snapshot.')
    const ids = new Set()
    return [key, rows.map((row) => {
      if (typeof row?.id !== 'string' || !row.id || ids.has(row.id)) throw new Error('The backend returned invalid record IDs.')
      ids.add(row.id)
      for (const field of config.fields) {
        const value = row[field.key]
        const valid = field.type === 'number' ? Number.isFinite(value)
          : typeof value === 'string' && (field.optional || value.trim()) &&
            (!field.choices || field.choices.includes(value)) &&
            (field.type !== 'date' || (/^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))))
        if (!valid) throw new Error('The backend returned invalid ' + key + ' data.')
      }
      return withCalculatedFields(key, row)
    })]
  }))
}

export const apiRecords = {
  async load(signal) {
    return normalizeRecords(await request(endpoints.snapshot, { signal }))
  },
  async save(records, key, draft, id) {
    return normalizeRecords(await request(id ? endpoints.record(key, id) : endpoints.collection(key), {
      method: id ? 'PATCH' : 'POST', body: draft,
    }))
  },
  async remove(records, key, id) {
    return normalizeRecords(await request(endpoints.record(key, id), { method: 'DELETE' }))
  },
}

export const campusRecords = {
  async load(signal) {
    return (await authenticatedRequest(endpoints.snapshot, { signal })).records
  },
  async save(records, key, draft, id) {
    const endpoint = id ? endpoints.record(key, id) : endpoints.collection(key)
    return (await authenticatedRequest(endpoint, { method: id ? 'PATCH' : 'POST', body: draft })).records
  },
  async remove(records, key, id) {
    return (await authenticatedRequest(endpoints.record(key, id), { method: 'DELETE' })).records
  },
}

export const configuredRecords = personalWorkspace ? campusRecords : apiRecords
