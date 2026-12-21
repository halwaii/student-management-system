import definitions from '../../backend/myproject/accounts/campus_fields.json'
import { modules } from './modules'

export const campusModules = Object.fromEntries(Object.entries(definitions).map(([key, [, , specs]]) => {
  const definition = modules[key]
  const fields = specs.map(([key, label, kind, maxLength, optional]) => ({
    key, label, optional, min: ({ age: 18, FEES: 1, CAPACITY: 1, FLOOR_NUMBER: 0, total_lectures: 0 })[key], maxLength: maxLength || undefined,
    type: ['date', 'number', 'email'].includes(kind) ? kind : undefined,
    choices: Array.isArray(kind) ? kind : kind === 'boolean' ? ['true', 'false'] : undefined,
    source: Object.hasOwn(definitions, kind) ? kind : undefined,
    pattern: kind === 'digits' ? '(0|[1-9][0-9]{0,18})' : undefined,
  }))
  return [key, {
    ...definition, native: true, fields, columns: fields, filters: fields.filter((field) => field.source).slice(0, 2).map((field) => field.key),
    ...(key === 'library' ? { title: 'Library loans', singular: 'loan', description: 'Manage book loans and returns.' } : {}),
  }]
}))
