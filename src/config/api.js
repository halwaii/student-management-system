export const seedEnabled = (import.meta.env?.VITE_ENABLE_SEED_DATA ?? 'true') === 'true'
export const apiBaseUrl = (import.meta.env?.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')
export const apiTimeout = 12000

export const endpoints = {
  snapshot: '/records',
  collection: (module) => '/records/' + encodeURIComponent(module),
  record: (module, id) => '/records/' + encodeURIComponent(module) + '/' + encodeURIComponent(id),
}
