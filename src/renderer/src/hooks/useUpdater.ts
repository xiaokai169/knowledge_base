import { useCallback, useEffect, useState } from 'react'
import type { UpdaterStatus } from '@shared/updater'

export function useUpdater(): {
  status: UpdaterStatus
  check: () => void
  download: () => void
  install: () => void
  dismiss: () => void
} {
  const [status, setStatus] = useState<UpdaterStatus>({ state: 'idle' })

  useEffect(() => window.api.updater.onStatus(setStatus), [])

  const check = useCallback((): void => {
    window.api.updater.check().then((res) => {
      if (!res.ok && res.message) {
        setStatus({ state: 'error', message: res.message })
      }
    })
  }, [])

  const download = useCallback((): void => {
    window.api.updater.download().then((res) => {
      if (!res.ok && res.message) {
        setStatus({ state: 'error', message: res.message })
      }
    })
  }, [])

  const install = useCallback((): void => window.api.updater.install(), [])
  const dismiss = useCallback((): void => setStatus({ state: 'idle' }), [])

  return { status, check, download, install, dismiss }
}
