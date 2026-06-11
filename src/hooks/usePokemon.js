import { useState, useEffect } from 'react'
import { fetchPokemon } from '../services/pokeapi'

/**
 * Fetches a single Pokémon's full data by name or numeric ID.
 * Returns { data, loading, error } so callers can render appropriate states.
 * The fetch is cancelled automatically if the component unmounts or nameOrId changes,
 * preventing stale state updates.
 */
export function usePokemon(nameOrId) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!nameOrId) { setData(null); return }

    let cancelled = false
    setLoading(true)
    setError(null)

    fetchPokemon(nameOrId)
      .then(d => { if (!cancelled) { setData(d); setLoading(false) } })
      .catch(e => { if (!cancelled) { setError(e.message); setLoading(false) } })

    // Cleanup: mark this fetch as stale so its result is ignored
    return () => { cancelled = true }
  }, [nameOrId])

  return { data, loading, error }
}

/**
 * Generic async hook that runs any async function and tracks its loading/error state.
 * `fn` is the async function to call. `deps` is the dependency array (same as useEffect).
 *
 * Used by NatureSelector and other components that need to fetch a list once on mount.
 * Note: deps is intentionally passed straight through — ESLint's exhaustive-deps rule is
 * suppressed because the caller decides what triggers a re-fetch.
 */
export function useAsync(fn, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: null })

  useEffect(() => {
    let cancelled = false
    setState(s => ({ ...s, loading: true, error: null }))

    fn()
      .then(data => { if (!cancelled) setState({ data, loading: false, error: null }) })
      .catch(e  => { if (!cancelled) setState({ data: null, loading: false, error: e.message }) })

    return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return state
}
