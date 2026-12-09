/// <reference types="google.maps" />
import { useEffect, useRef } from 'react'
import type { LatLng } from '../geo/distance'
import type { University } from '../geo/universities'
import { importMapsLibrary, mapIdFromEnv } from './loadGoogleMaps'

export interface NearbyMapProps {
  apiKey: string
  mapId?: string
  listing: LatLng | null
  universities: University[]
  radiusKm?: number
  /** Live "you are here" position; kept in memory by the caller, never saved. */
  live?: LatLng | null
  highlightUniversityId?: string
  height?: number
}

/**
 * Read-only map: listing pin, university pins with short-name glyphs, the search
 * radius around the listing, an optional live dot, and fit-to-bounds.
 */
export function NearbyMap({
  apiKey,
  mapId,
  listing,
  universities,
  radiusKm = 5,
  live = null,
  highlightUniversityId,
  height = 320,
}: NearbyMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<google.maps.Map | null>(null)
  const libsRef = useRef<{
    marker: google.maps.MarkerLibrary
    maps: google.maps.MapsLibrary
  } | null>(null)
  const overlaysRef = useRef<Array<() => void>>([])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const maps = await importMapsLibrary<google.maps.MapsLibrary>(
        apiKey,
        'maps',
      )
      const marker = await importMapsLibrary<google.maps.MarkerLibrary>(
        apiKey,
        'marker',
      )
      if (cancelled || !containerRef.current) return
      libsRef.current = { maps, marker }
      mapRef.current = new maps.Map(containerRef.current, {
        center: listing ?? universities[0] ?? { lat: 23.8103, lng: 90.4125 },
        zoom: 13,
        mapId: mapIdFromEnv(mapId),
        streetViewControl: false,
        mapTypeControl: false,
      })
      draw()
    })().catch(() => {
      /* Maps unavailable: the surrounding page shows text instead */
    })
    return () => {
      cancelled = true
    }
    // Map is created once; draw() handles data changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey, mapId])

  useEffect(() => {
    draw()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listing, universities, radiusKm, live, highlightUniversityId])

  function draw() {
    const map = mapRef.current
    const libs = libsRef.current
    if (!map || !libs) return
    overlaysRef.current.forEach((clear) => clear())
    overlaysRef.current = []
    const bounds = new google.maps.LatLngBounds()
    const { marker: markerLib, maps: mapsLib } = libs

    if (listing) {
      const pin = new markerLib.AdvancedMarkerElement({
        map,
        position: listing,
        title: 'Listing',
      })
      overlaysRef.current.push(() => {
        pin.map = null
      })
      bounds.extend(listing)
      const circle = new mapsLib.Circle({
        map,
        center: listing,
        radius: radiusKm * 1000,
        strokeColor: '#2563eb',
        strokeOpacity: 0.6,
        fillColor: '#2563eb',
        fillOpacity: 0.08,
        clickable: false,
      })
      overlaysRef.current.push(() => circle.setMap(null))
    }

    for (const u of universities) {
      const highlighted = u.id === highlightUniversityId
      const glyph = new markerLib.PinElement({
        glyph: u.shortName.slice(0, 5),
        glyphColor: '#ffffff',
        background: highlighted ? '#16a34a' : '#7c3aed',
        borderColor: '#ffffff',
        scale: highlighted ? 1.2 : 1,
      })
      const pin = new markerLib.AdvancedMarkerElement({
        map,
        position: u,
        title: u.name,
        content: glyph.element,
      })
      overlaysRef.current.push(() => {
        pin.map = null
      })
      bounds.extend(u)
    }

    if (live) {
      const dot = new markerLib.PinElement({
        background: '#0ea5e9',
        borderColor: '#ffffff',
        glyphColor: '#ffffff',
        scale: 0.8,
      })
      const liveMarker = new markerLib.AdvancedMarkerElement({
        map,
        position: live,
        title: 'You are here',
        content: dot.element,
      })
      overlaysRef.current.push(() => {
        liveMarker.map = null
      })
      bounds.extend(live)
    }

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, 48)
    }
  }

  return (
    <div
      ref={containerRef}
      className="nearby-map"
      role="region"
      aria-label="Map of the listing and nearby universities"
      style={{ height, width: '100%' }}
    />
  )
}
