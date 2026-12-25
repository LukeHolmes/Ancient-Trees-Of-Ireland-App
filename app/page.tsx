import { Suspense } from 'react'
import MapAppLoader from '@/components/MapAppLoader'

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="h-screen flex items-center justify-center text-parchment/60" role="status">
          Loading map…
        </div>
      }
    >
      <MapAppLoader />
    </Suspense>
  )
}