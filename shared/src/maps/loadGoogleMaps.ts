/// <reference types="google.maps" />
/**
 * Loads the Google Maps JavaScript API once, using the async loader and importLibrary.
 * The API key is passed in by each app from its own VITE_GOOGLE_MAPS_API_KEY, so the
 * shared package never reads Vite env directly. Restrict the key by HTTP referrer and
 * to the Maps JavaScript and Geocoding APIs.
 */

export const DEFAULT_MAP_ID = 'DEMO_MAP_ID'

declare global {
  interface Window {
    google?: typeof google
  }
}

let loading: Promise<typeof google.maps> | null = null

export function mapIdFromEnv(value: string | undefined): string {
  return value && value.trim() ? value.trim() : DEFAULT_MAP_ID
}

export function loadGoogleMaps(apiKey: string): Promise<typeof google.maps> {
  if (typeof window === 'undefined')
    return Promise.reject(new Error('Maps can only load in a browser.'))
  const existing = window.google as typeof google | undefined
  if (existing?.maps?.importLibrary) return Promise.resolve(existing.maps)
  if (!apiKey.trim())
    return Promise.reject(new Error('Google Maps key is not configured.'))
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    const params = new URLSearchParams({
      key: apiKey,
      loading: 'async',
      v: 'weekly',
      region: 'BD',
    })
    script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`
    script.async = true
    script.onload = () => {
      const loaded = window.google as typeof google | undefined
      if (loaded?.maps?.importLibrary) resolve(loaded.maps)
      else {
        loading = null
        reject(new Error('Google Maps loaded without importLibrary.'))
      }
    }
    script.onerror = () => {
      loading = null
      script.remove()
      reject(
        new Error('Google Maps failed to load. Check the key and referrer.'),
      )
    }
    document.head.appendChild(script)
  })
  return loading
}

/** Loads a named library, e.g. 'maps', 'marker', 'geocoding', 'core'. */
export async function importMapsLibrary<T = unknown>(
  apiKey: string,
  name: 'maps' | 'marker' | 'geocoding' | 'core',
): Promise<T> {
  const maps = await loadGoogleMaps(apiKey)
  return (await maps.importLibrary(name)) as T
}
