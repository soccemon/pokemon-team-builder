// Root application component.
// Owns all top-level state: the active team, saved teams, and dark mode preference.
// Child components receive slices of state and callbacks — they never touch localStorage directly.

import { useState, useEffect } from 'react'
import { evictApiCache } from './services/pokeapi'
import Navbar from './components/Navbar/Navbar'
import TeamGrid from './components/TeamGrid/TeamGrid'
import TeamAnalysis from './components/TeamAnalysis/TeamAnalysis'
import SavedTeams from './components/SavedTeams/SavedTeams'
import styles from './App.module.css'

const EMPTY_TEAM        = Array(6).fill(null) // six empty slots
const TEAM_STORAGE_KEY  = 'teamdex_current_team'
const SAVED_TEAMS_KEY   = 'teamdex_saved_teams'

/** Reads the active team from localStorage, falling back to six empty slots on error. */
function loadTeam() {
  try {
    const raw = localStorage.getItem(TEAM_STORAGE_KEY)
    return raw ? JSON.parse(raw) : EMPTY_TEAM
  } catch { return EMPTY_TEAM }
}

/** Reads the list of saved teams from localStorage, falling back to an empty array on error. */
function loadSavedTeams() {
  try {
    const raw = localStorage.getItem(SAVED_TEAMS_KEY)
    console.log('[TeamDex] loadSavedTeams raw value:', raw)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    console.log('[TeamDex] loadSavedTeams parsed:', parsed.length, 'teams')
    return parsed
  } catch (err) {
    console.error('[TeamDex] loadSavedTeams error:', err)
    return []
  }
}

export default function App() {
  // Dark mode state: read from localStorage so preference survives page reloads
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('teamdex_dark') === 'true'
  })

  // The six-slot team currently being built (null = empty slot)
  const [team, setTeam] = useState(loadTeam)

  // All named teams the user has previously saved
  const [savedTeams, setSavedTeams] = useState(loadSavedTeams)

  // Controls whether the "My Teams" modal is open
  const [showSaved, setShowSaved] = useState(false)

  // Apply dark/light theme by toggling a data attribute on <html>.
  // CSS variables in globals.css switch based on [data-theme="dark"].
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light')
    localStorage.setItem('teamdex_dark', darkMode)
  }, [darkMode])

  // Persist the active team to localStorage whenever it changes.
  // Wrapped in try/catch because QuotaExceededError thrown inside a useEffect
  // is not caught by React and causes a white screen.
  useEffect(() => {
    try {
      localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(team))
    } catch {
      // Storage quota exceeded — the team won't persist this session but the app stays alive
    }
  }, [team])

  /** Replaces the Pokémon in one slot. Called after the editor's "Confirm" button. */
  function updateSlot(index, pokemon) {
    setTeam(prev => {
      const next = [...prev]
      next[index] = pokemon
      return next
    })
  }

  /** Clears one slot, removing its Pokémon from the team. */
  function removeSlot(index) {
    setTeam(prev => {
      const next = [...prev]
      next[index] = null
      return next
    })
  }

  /**
   * Writes saved teams to localStorage. If the first attempt fails (quota exceeded),
   * evicts the large per-URL API cache entries to free space and retries once.
   * API cache entries are expendable — they re-fetch from the network as needed.
   */
  function persistSavedTeams(next) {
    try {
      localStorage.setItem(SAVED_TEAMS_KEY, JSON.stringify(next))
      const verify = localStorage.getItem(SAVED_TEAMS_KEY)
      console.log('[TeamDex] save succeeded, verify read back:', verify ? 'OK' : 'MISSING')
    } catch (err) {
      console.error('[TeamDex] save failed (first attempt):', err)
      evictApiCache()
      try {
        localStorage.setItem(SAVED_TEAMS_KEY, JSON.stringify(next))
        console.log('[TeamDex] save succeeded after cache eviction')
      } catch (err2) {
        console.error('[TeamDex] save failed even after eviction:', err2)
      }
    }
  }

  /**
   * Saves the current team under a given name.
   * Each entry gets a unique numeric ID (Date.now()) so teams can be deleted by ID later.
   */
  function saveTeam(name) {
    const entry = { id: Date.now(), name, team: [...team] }
    setSavedTeams(prev => {
      const next = [...prev, entry]
      persistSavedTeams(next)
      return next
    })
  }

  /** Removes a saved team by its ID. */
  function deleteSavedTeam(id) {
    setSavedTeams(prev => {
      const next = prev.filter(t => t.id !== id)
      persistSavedTeams(next)
      return next
    })
  }

  /** Loads a saved team back into the builder and closes the saved-teams modal. */
  function loadSavedTeam(saved) {
    setTeam(saved.team)
    setShowSaved(false)
  }

  return (
    <div className={styles.app}>
      <Navbar
        darkMode={darkMode}
        onToggleDark={() => setDarkMode(d => !d)}
        onSaveTeam={saveTeam}
        onShowSaved={() => setShowSaved(true)}
        team={team}
      />

      <main className={styles.main}>
        {/* Top section: the six-slot team builder grid */}
        <TeamGrid team={team} onUpdate={updateSlot} onRemove={removeSlot} />

        {/* Bottom section: type coverage chart + validation checklist */}
        <TeamAnalysis team={team} />
      </main>

      {/* My Teams modal — rendered only when open */}
      {showSaved && (
        <SavedTeams
          savedTeams={savedTeams}
          onLoad={loadSavedTeam}
          onDelete={deleteSavedTeam}
          onClose={() => setShowSaved(false)}
        />
      )}
    </div>
  )
}
