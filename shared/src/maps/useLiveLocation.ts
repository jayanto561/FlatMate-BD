/// <reference types="google.maps" />
import { useCallback, useEffect, useState } from 'react'
import type { LatLng } from '../geo/distance'

export type LiveLocationStatus =
  'off' | 'requesting' | 'active' | 'denied' | 'unavailable' | 'error'

/**
 * Watches the device position while enabled. Positions live only in React state:
 * they are never written to Firestore or storage.
 */
export function useLiveLocation(enabled: boolean) {
  const [status, setStatus] = useState<LiveLocationStatus>('off')
  const [position, setPosition] = useState<LatLng | null>(null)
  const [accuracy, setAccuracy] = useState<number | null>(null)

  useEffect(() => {
    if (!enabled) {
      setStatus('off')
      setPosition(null)
      setAccuracy(null)
      return
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('unavailable')
      return
    }
    setStatus('requesting')
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setStatus('active')
        setPosition({ lat: p.coords.latitude, lng: p.coords.longitude })
        setAccuracy(p.coords.accuracy)
      },
      (err) => {
        // GeolocationPositionError: 1 = PERMISSION_DENIED, 2 = unavailable, 3 = timeout
        setStatus(err.code === 1 ? 'denied' : 'error')
        setPosition(null)
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    )
    return () => navigator.geolocation.clearWatch(id)
  }, [enabled])

  const stop = useCallback(() => setStatus('off'), [])
  return { status, position, accuracy, stop }
}

/** One-off position read used when an owner pins their own listing (saved, unlike live location). */
export function currentPositionOnce(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation)
      return reject(new Error('Location is not supported in this browser.'))
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (err) =>
        reject(
          new Error(
            err.code === 1
              ? 'Location permission was denied.'
              : 'Could not read your location.',
          ),
        ),
      { enableHighAccuracy: true, timeout: 15_000 },
    )
  })
}
