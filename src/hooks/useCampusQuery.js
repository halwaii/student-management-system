import { useEffect, useState } from 'react'
import { authenticatedRequest } from '../services/authSession'

export function useCampusQuery(endpoint, revision = 0) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    if (!endpoint) return
    const controller = new AbortController()
    authenticatedRequest(endpoint, { signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted) setResult({ endpoint, revision, data })
      })
      .catch(error => {
        if (!controller.signal.aborted) setResult({ endpoint, revision, error: error.message })
      })
    return () => controller.abort()
  }, [endpoint, revision])
  return result?.endpoint === endpoint && result.revision === revision ? result : {}
}
