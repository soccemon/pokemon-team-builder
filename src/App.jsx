import { useState, useEffect } from 'react'
import Navbar from './components/Navbar/Navbar'
import TeamGrid from './components/TeamGrid/TeamGrid'
import TeamAnalysis from './components/TeamAnalysis/TeamAnalysis'
import SavedTeams from './components/SavedTeams/SavedTeams'
import styles from './App.module.css'

const EMPTY_TEAM = Array(6).fill(null)
const TEAM_STORAGE_KEY = 'teamdex_current_team'
const SAVED_TEAMS_KEY = 'teamdex_saved_teams'

function loadTeam() {
  try {
    const raw = localStorage.getItem(TEAM_STORAGE_KEY)
    return raw ? JSON.parse(raw) : EMPTY_TEAM
  } catch { return EMPTY_TEAM }
}

function loadSavedTeams() {
  try {
    const raw = localStorage.getItem(SAVED_TEAMS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('teamdex_dark') === 'true'
  })
  const [team, setTeam] = useState(loadTeam)
  const [savedTeams, setSavedTeams] = useState(loadSavedTeams)
  const [showSaved, setShowSaved] = useState(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light')
    localStorage.setItem('teamdex_dark', darkMode)
  }, [darkMode])

  useEffect(() => {
    try {
      localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(team))
    } catch {
      // Storage quota exceeded — team won't persist this session but app stays alive
    }
  }, [team])

  function updateSlot(index, pokemon) {
    setTeam(prev => {
      const next = [...prev]
      next[index] = pokemon
      return next
    })
  }

  function removeSlot(index) {
    setTeam(prev => {
      const next = [...prev]
      next[index] = null
      return next
    })
  }

  function saveTeam(name) {
    const entry = { id: Date.now(), name, team: [...team] }
    setSavedTeams(prev => {
      const next = [...prev, entry]
      try { localStorage.setItem(SAVED_TEAMS_KEY, JSON.stringify(next)) } catch {}
      return next
    })
  }

  function deleteSavedTeam(id) {
    setSavedTeams(prev => {
      const next = prev.filter(t => t.id !== id)
      try { localStorage.setItem(SAVED_TEAMS_KEY, JSON.stringify(next)) } catch {}
      return next
    })
  }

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
        <TeamGrid team={team} onUpdate={updateSlot} onRemove={removeSlot} />
        <TeamAnalysis team={team} />
      </main>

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
