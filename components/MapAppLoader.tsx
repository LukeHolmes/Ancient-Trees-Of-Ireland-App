'use client'

import { useEffect, useState } from 'react'
import type { TreeRecord } from '@/types/tree'
import MapApp from '@/components/MapApp'
import { countAwaitingCoordinates, normalizeMappableTrees } from '@/lib/trees'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      records: TreeRecord[]
      mappableTrees: ReturnType<typeof normalizeMappableTrees>
      awaitingCoordinates: number
    }

export default function MapAppLoader() {
  const [state, setState] = useState<LoadState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    fetch('/data/trees.json', { cache: 'force-cache' })
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load tree data (${res.status})`)
        return res.json() as Promise<TreeRecord[]>
      })
      .then((records) => {
        if (cancelled) return
        setState({
          status: 'ready',
          records,
          mappableTrees: normalizeMappableTrees(records),
          awaitingCoordinates: countAwaitingCoordinates(records),
        })
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const message = err instanceof Error ? err.message : 'Failed to load tree data'
        setState({ status: 'error', message })
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (state.status === 'loading') {
    return (
      <div
        className="h-screen flex flex-col items-center justify-center gap-3 text-parchment/80"
        role="status"
        aria-live="polite"
      >
        <p className="text-sm">Loading heritage tree map…</p>
        <p className="text-xs text-parchment/60">Fetching the heritage tree survey dataset</p>
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="h-screen flex items-center justify-center px-6 text-center text-parchment/80">
        <p role="alert">{state.message}</p>
      </div>
    )
  }

  return (
    <MapApp
      records={state.records}
      mappableTrees={state.mappableTrees}
      awaitingCoordinates={state.awaitingCoordinates}
    />
  )
}