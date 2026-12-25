'use client'

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup, GeoJSON, useMap } from 'react-leaflet'
import MarkerClusterGroup from 'react-leaflet-cluster'
import type { GeoJsonObject } from 'geojson'
import type { Tree } from '@/types/tree'
import { getBasemapConfig } from '@/lib/basemap'
import { placementPopupNote } from '@/lib/placementPopupNote'

const BROAD_TYPE_COLORS: Record<string, string> = {
  Oaks: '#8B6914',
  Beeches: '#A0522D',
  Ashes: '#6B8E4E',
  Pines: '#2D5A27',
  Cedars: '#4E7C59',
  Firs: '#3A6B3A',
  Spruces: '#2E5E2E',
  Chestnuts: '#9B6B3A',
  'Horse Chestnuts': '#C4943A',
  Maples: '#C4663A',
  'Plane Trees': '#8FAF8F',
  Birches: '#B8A882',
  Alders: '#5C7A5C',
  Willows: '#7AAF5C',
  'Southern Beeches': '#8B5E3C',
  'Monkey Puzzle': '#4A7C4A',
  Yews: '#1C4A2A',
  Hollies: '#2D6A4F',
  Elms: '#7A9A6A',
  Walnuts: '#7A5C3A',
  Larches: '#9A7A5C',
  Cypresses: '#4A6A4A',
  Redwoods: '#8B3A2A',
  Magnolias: '#C49AAA',
  Mulberries: '#6A2A5A',
  'Tree Ferns': '#3A7A5A',
}

function getBroadTypeColor(broadType: string): string {
  return BROAD_TYPE_COLORS[broadType] ?? '#4A7C59'
}

function treeLabel(tree: Tree): string {
  return tree.commonName || tree.taxonName || `Tree ${tree.id}`
}

interface FlyControllerProps {
  flyTo: { lat: number; lng: number } | null
}

function FlyController({ flyTo }: FlyControllerProps) {
  const map = useMap()
  const prevFlyTo = useRef<{ lat: number; lng: number } | null>(null)

  useEffect(() => {
    if (
      flyTo &&
      (prevFlyTo.current?.lat !== flyTo.lat || prevFlyTo.current?.lng !== flyTo.lng)
    ) {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (prefersReducedMotion) {
        map.setView([flyTo.lat, flyTo.lng], 14)
      } else {
        map.flyTo([flyTo.lat, flyTo.lng], 14, { duration: 1.2 })
      }
      prevFlyTo.current = flyTo
    }
  }, [flyTo, map])

  return null
}

function PanToKeyboardFocus({ tree }: { tree: Tree | null }) {
  const map = useMap()
  const lastId = useRef<string | null>(null)

  useEffect(() => {
    if (!tree || tree.id === lastId.current) return
    lastId.current = tree.id
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) {
      map.panTo([tree.lat, tree.lng])
    } else {
      map.panTo([tree.lat, tree.lng], { animate: true, duration: 0.35 })
    }
  }, [tree, map])

  return null
}

function CountyBoundariesLayer({ enabled }: { enabled: boolean }) {
  const [data, setData] = useState<GeoJsonObject | null>(null)

  useEffect(() => {
    if (!enabled || data) return
    fetch('/data/counties-roi.geojson')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json) setData(json as GeoJsonObject)
      })
      .catch(() => {})
  }, [enabled, data])

  if (!enabled || !data) return null

  return (
    <GeoJSON
      data={data}
      style={{
        color: 'rgba(196, 148, 58, 0.55)',
        weight: 1,
        fillOpacity: 0,
      }}
    />
  )
}

interface MapViewProps {
  trees: Tree[]
  selectedId: string | null
  flyTo: { lat: number; lng: number } | null
  onSelectTree: (tree: Tree) => void
  showCountyBoundaries: boolean
}

export default function MapView({
  trees,
  selectedId,
  flyTo,
  onSelectTree,
  showCountyBoundaries,
}: MapViewProps) {
  const basemap = getBasemapConfig()
  const [keyboardIndex, setKeyboardIndex] = useState(0)
  const [mapFocused, setMapFocused] = useState(false)

  const orderedTrees = useMemo(
    () =>
      [...trees].sort((a, b) => {
        if (a.lat !== b.lat) return b.lat - a.lat
        if (a.lng !== b.lng) return a.lng - b.lng
        return Number(a.id) - Number(b.id)
      }),
    [trees]
  )

  useEffect(() => {
    if (orderedTrees.length === 0) {
      setKeyboardIndex(0)
      return
    }
    setKeyboardIndex((prev) => {
      if (selectedId) {
        const selectedIdx = orderedTrees.findIndex((t) => t.id === selectedId)
        if (selectedIdx >= 0) return selectedIdx
      }
      return Math.min(prev, orderedTrees.length - 1)
    })
  }, [orderedTrees, selectedId])

  const focusedTree = orderedTrees[keyboardIndex] ?? null

  const moveFocus = useCallback(
    (delta: number) => {
      if (orderedTrees.length === 0) return
      setKeyboardIndex((prev) => {
        const next = (prev + delta + orderedTrees.length) % orderedTrees.length
        return next
      })
    },
    [orderedTrees.length]
  )

  const handleKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (orderedTrees.length === 0) return

      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowDown':
          event.preventDefault()
          event.stopPropagation()
          moveFocus(1)
          break
        case 'ArrowLeft':
        case 'ArrowUp':
          event.preventDefault()
          event.stopPropagation()
          moveFocus(-1)
          break
        case 'Home':
          event.preventDefault()
          event.stopPropagation()
          setKeyboardIndex(0)
          break
        case 'End':
          event.preventDefault()
          event.stopPropagation()
          setKeyboardIndex(orderedTrees.length - 1)
          break
        case 'Enter':
        case ' ':
          event.preventDefault()
          event.stopPropagation()
          if (focusedTree) onSelectTree(focusedTree)
          break
        default:
          break
      }
    },
    [focusedTree, moveFocus, onSelectTree, orderedTrees.length]
  )

  const liveMessage = focusedTree
    ? `${keyboardIndex + 1} of ${orderedTrees.length}: ${treeLabel(focusedTree)}${
        focusedTree.county ? `, ${focusedTree.county}` : ''
      }`
    : 'No trees on the map for the current filters'

  return (
    <div
      className="relative h-full w-full outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-inset"
      tabIndex={0}
      role="application"
      aria-label={`Heritage tree map with ${orderedTrees.length} markers. Use arrow keys to move between markers, Enter or Space to open tree details, Home and End for first and last.`}
      aria-roledescription="interactive map"
      data-testid="keyboard-map-region"
      onKeyDown={handleKeyDown}
      onFocus={() => setMapFocused(true)}
      onBlur={() => setMapFocused(false)}
    >
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {mapFocused ? liveMessage : ''}
      </p>
      <MapContainer
        center={[53.4, -7.9]}
        zoom={7}
        className={basemap.containerClassName}
        style={{ height: '100%', width: '100%' }}
        zoomControl={true}
        keyboard={false}
      >
        <TileLayer attribution={basemap.attribution} url={basemap.url} />
        <FlyController flyTo={flyTo} />
        <PanToKeyboardFocus tree={mapFocused ? focusedTree : null} />
        <CountyBoundariesLayer enabled={showCountyBoundaries} />
        <MarkerClusterGroup chunkedLoading maxClusterRadius={40}>
          {orderedTrees.map((tree) => {
            const isSelected = selectedId === tree.id
            const isKeyboardFocused = mapFocused && focusedTree?.id === tree.id
            const color = getBroadTypeColor(tree.broadType)
            const placementNote = placementPopupNote(tree)
            return (
              <CircleMarker
                key={tree.id}
                center={[tree.lat, tree.lng]}
                radius={isSelected || isKeyboardFocused ? 12 : 7}
                pathOptions={{
                  fillColor: color,
                  fillOpacity: isSelected || isKeyboardFocused ? 1 : 0.82,
                  color: isKeyboardFocused
                    ? '#F5D78A'
                    : isSelected
                      ? '#F5F0E8'
                      : 'rgba(255,255,255,0.4)',
                  weight: isKeyboardFocused ? 3 : isSelected ? 2 : 1,
                }}
                eventHandlers={{
                  click: () => onSelectTree(tree),
                }}
              >
                <Popup>
                  <div style={{ fontFamily: 'Georgia, serif', minWidth: 200 }}>
                    <div
                      style={{
                        fontWeight: 'bold',
                        fontSize: '1rem',
                        color: '#F5F0E8',
                        marginBottom: 4,
                      }}
                    >
                      {tree.commonName || tree.taxonName || 'Unknown'}
                    </div>
                    {tree.taxonName && tree.taxonName !== tree.commonName && (
                      <div
                        style={{
                          fontStyle: 'italic',
                          fontSize: '0.8rem',
                          color: '#C4943A',
                          marginBottom: 6,
                        }}
                      >
                        {tree.taxonName}
                      </div>
                    )}
                    <div style={{ fontSize: '0.8rem', color: '#b8cfb8', marginBottom: 2 }}>
                      Site: {tree.siteName || 'Unknown site'}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#b8cfb8', marginBottom: 2 }}>
                      County: {tree.county}
                    </div>
                    {placementNote && (
                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: '#C4943A',
                          marginTop: 8,
                          lineHeight: 1.35,
                        }}
                      >
                        {placementNote}
                      </div>
                    )}
                    <div
                      style={{ fontSize: '0.7rem', color: '#b8cfb8', marginTop: 8, opacity: 0.85 }}
                    >
                      Open the tree browser for full heritage details and a shareable link.
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            )
          })}
        </MarkerClusterGroup>
      </MapContainer>
    </div>
  )
}
