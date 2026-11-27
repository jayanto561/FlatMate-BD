/**
 * Shared React hooks for Firebase auth state.
 *
 * Usage:
 *   import { useAuth } from '@shared/hooks'
 *   const { user, loading } = useAuth()
 */

import { useState, useEffect } from 'react'
import { onAuth } from './auth.js'
import type { User } from './auth.js'

export interface AuthState {
  user: User | null
  loading: boolean
}

/** Subscribe to Firebase auth state.  Returns `{ user, loading }`. */
export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({ user: null, loading: true })

  useEffect(() => {
    const unsubscribe = onAuth((user) => {
      setState({ user, loading: false })
    })
    return unsubscribe
  }, [])

  return state
}
