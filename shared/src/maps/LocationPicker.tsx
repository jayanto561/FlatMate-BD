/// <reference types="google.maps" />
import { useEffect, useRef, useState } from 'react'
import { isInBangladesh, type LatLng } from '../geo/distance'
import { importMapsLibrary, mapIdFromEnv } from './loadGoogleMaps'
import { currentPositionOnce } from './useLiveLocation'

const DHAKA_CENTER: LatLng = { lat: 23.8103, lng: 90.4125 }

export interface LocationPickerProps {
  apiKey: string
  mapId?: string
  value: LatLng | null
  /** Called with the saved pin and, when known, the reverse-geocoded address. */
  onChange: (point: LatLng, address?: string) => void
}

/**
 * Owner-side pin picker: address search (region BD), draggable pin, click to place,
 * "use my location" (one-off, saved with the listing), reverse geocoding, and
 * rejection of any point outside Bangladesh.
 */
export function LocationPicker({
  apiKey,
  mapId,
  value,
  onChange,
}: LocationPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<google.maps.Map | null>(null)
  const markerRef = useRef<google.maps.marker.AdvancedMarkerElement | null>(
    null,
  )
  const geocoderRef = useRef<google.maps.Geocoder | null>(null)
  const onChangeRef = useRef(onChange)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    onChangeRef.current = onChange
  })

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const maps = await importMapsLibrary<google.maps.MapsLibrary>(
          apiKey,
          'maps',
        )
        const markerLib = await importMapsLibrary<google.maps.MarkerLibrary>(
          apiKey,
          'marker',
        )
        const geo = await importMapsLibrary<google.maps.GeocodingLibrary>(
          apiKey,
          'geocoding',
        )
        if (cancelled || !containerRef.current) return
        const start = value ?? DHAKA_CENTER
        const map = new maps.Map(containerRef.current, {
          center: start,
          zoom: value ? 16 : 13,
          mapId: mapIdFromEnv(mapId),
          streetViewControl: false,
          mapTypeControl: false,
        })
        const marker = new markerLib.AdvancedMarkerElement({
          map: value ? map : null,
          position: value ?? start,
          gmpDraggable: true,
        })
        mapRef.current = map
        markerRef.current = marker
        geocoderRef.current = new geo.Geocoder()
        map.addListener('click', (e: google.maps.MapMouseEvent) => {
          if (e.latLng) place({ lat: e.latLng.lat(), lng: e.latLng.lng() })
        })
        marker.addListener('dragend', () => {
          const pos = marker.position as google.maps.LatLngLiteral | null
          if (pos) place({ lat: pos.lat, lng: pos.lng })
        })
        setReady(true)
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : 'Maps unavailable.')
      }
    })()
    return () => {
      cancelled = true
    }
    // The map is created once; later value changes move the marker below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey, mapId])

  useEffect(() => {
    const map = mapRef.current
    const marker = markerRef.current
    if (!map || !marker || !value) return
    marker.position = value
    marker.map = map
  }, [value, ready])

  function place(point: LatLng) {
    setError('')
    if (!isInBangladesh(point)) {
      setError('That pin is outside Bangladesh. Move it inside the country.')
      return
    }
    const map = mapRef.current
    const marker = markerRef.current
    if (map && marker) {
      marker.position = point
      marker.map = map
      map.panTo(point)
    }
    onChangeRef.current(point)
    const geocoder = geocoderRef.current
    if (!geocoder) return
    geocoder
      .geocode({ location: point })
      .then((res) => {
        const address = res.results[0]?.formatted_address
        if (address) onChangeRef.current(point, address)
      })
      .catch(() => {
        /* address is optional; the pin is already saved */
      })
  }

  async function search() {
    const geocoder = geocoderRef.current
    if (!geocoder || !query.trim()) return
    setError('')
    setStatus('Searching…')
    try {
      const res = await geocoder.geocode({
        address: `${query.trim()}, Bangladesh`,
        region: 'bd',
      })
      const loc = res.results[0]?.geometry.location
      if (!loc) throw new Error('No match found in Bangladesh.')
      place({ lat: loc.lat(), lng: loc.lng() })
      setStatus('')
    } catch (e) {
      setStatus('')
      setError(e instanceof Error ? e.message : 'Search failed.')
    }
  }

  async function useMyLocation() {
    setError('')
    setStatus('Reading your location…')
    try {
      place(await currentPositionOnce())
      setStatus('')
    } catch (e) {
      setStatus('')
      setError(e instanceof Error ? e.message : 'Location unavailable.')
    }
  }

  return (
    <div className="location-picker">
      <div className="location-picker-search">
        <input
          type="search"
          aria-label="Search address in Bangladesh"
          placeholder="Search an address or area"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              void search()
            }
          }}
        />
        <button type="button" onClick={() => void search()} disabled={!ready}>
          Search
        </button>
        <button
          type="button"
          onClick={() => void useMyLocation()}
          disabled={!ready}
        >
          Use my location
        </button>
      </div>
      <div
        ref={containerRef}
        className="location-picker-map"
        role="region"
        aria-label="Pick the listing location on the map"
        style={{ height: 320, width: '100%' }}
      />
      <p className="location-picker-hint">
        Click the map or drag the pin. Pins must be inside Bangladesh.
      </p>
      {status && <p role="status">{status}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
