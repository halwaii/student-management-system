import test from 'node:test'
import assert from 'node:assert/strict'
import { request } from '../src/services/apiClient.js'
import { normalizeRecords } from '../src/services/apiRecords.js'
import { createSeed } from '../src/data/seed.js'

test('backend snapshots preserve empty collections and reject incomplete data', () => {
  const records = Object.fromEntries(Object.keys(createSeed()).map((key) => [key, []]))
  assert.deepEqual(normalizeRecords({ records }), records)
  assert.throws(() => normalizeRecords({ records: {} }), /incomplete/)
  assert.equal(normalizeRecords({ records: createSeed() }).students.length, 36)
})

test('API sends JSON, multipart and optional in-memory bearer tokens', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({ ok: true }))
  const baseUrl = 'https://college.example/api'
  await request('/records', { baseUrl, method: 'POST', body: { name: 'Record' }, token: 'test-token' })
  const [url, options] = mock.mock.calls[0].arguments
  assert.equal(url.href, baseUrl + '/records')
  assert.equal(options.headers.get('Authorization'), 'Bearer test-token')
  assert.deepEqual(JSON.parse(options.body), { name: 'Record' })
  const body = new FormData()
  body.append('name', 'Record')
  await request('/records', { baseUrl, method: 'POST', body })
  assert.equal(mock.mock.calls[1].arguments[1].headers.has('Content-Type'), false)
})

test('API distinguishes expired sessions, denied access, network failures and timeouts', async (t) => {
  const baseUrl = 'https://college.example/api'
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 401 }))
  await assert.rejects(request('/records', { baseUrl }), /valid backend session/)
  mock.mock.mockImplementation(async () => new Response(null, { status: 403 }))
  await assert.rejects(request('/records', { baseUrl }), /permission/)
  mock.mock.mockImplementation(async () => { throw new TypeError('Failed to fetch') })
  await assert.rejects(request('/records', { baseUrl }), /CORS/)
  mock.mock.mockImplementation(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30))
    throw new TypeError('Timed out')
  })
  await assert.rejects(request('/records', { baseUrl, timeout: 5 }), /too long/)
})
