import { useEffect, useRef, useState } from 'react'
import { personalWorkspace, seedEnabled } from '../config/api.js'
import { modules } from '../data/modules.js'
import { configuredRecords } from '../services/apiRecords.js'
import { getSaveError } from '../utils/records.js'

const empty = Object.fromEntries(Object.keys(modules).map((key) => [key, []]))
const service = seedEnabled
  ? import('../services/seedRecords.js').then((module) => module.seedRecords)
  : Promise.resolve(configuredRecords)

export function useRecords() {
  const [records, setRecords] = useState(empty)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const busy = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const next = await (await service).load(controller.signal)
        if (!controller.signal.aborted) setRecords(next)
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure.message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setLoading(true)
    setError('')
    setAttempt((value) => value + 1)
  }

  async function mutate(method, ...args) {
    if (busy.current) return 'Another change is being saved.'
    busy.current = true
    try {
      setRecords(await (await service)[method](records, ...args))
      return ''
    } catch (failure) {
      return failure.message || 'The operation could not be completed.'
    } finally {
      busy.current = false
    }
  }

  function save(key, draft, id) {
    return (!personalWorkspace && getSaveError(key, draft, records, id)) || mutate('save', key, draft, id)
  }

  return { records, loading, error, retry, save, remove: (key, id) => mutate('remove', key, id) }
}
