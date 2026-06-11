import { useState } from 'react'
import DarkModeToggle from '../DarkModeToggle/DarkModeToggle'
import styles from './Navbar.module.css'

export default function Navbar({ darkMode, onToggleDark, onSaveTeam, onShowSaved, team }) {
  const [showSaveDlg, setShowSaveDlg] = useState(false)
  const [teamName, setTeamName] = useState('')

  function handleSave(e) {
    e.preventDefault()
    const name = teamName.trim() || `Team ${new Date().toLocaleDateString()}`
    onSaveTeam(name)
    setTeamName('')
    setShowSaveDlg(false)
  }

  return (
    <header className={styles.navbar}>
      <div className={styles.brand}>
        <span className={styles.logo}>⬡</span>
        <span className={styles.title}>TeamDex</span>
        <span className={styles.subtitle}>Team Builder</span>
      </div>

      <nav className={styles.actions}>
        <button className={styles.btn} onClick={() => setShowSaveDlg(true)}>
          Save Team
        </button>
        <button className={styles.btnOutline} onClick={onShowSaved}>
          My Teams
        </button>
        <DarkModeToggle darkMode={darkMode} onToggle={onToggleDark} />
      </nav>

      {showSaveDlg && (
        <div className="modalBackdrop" onClick={() => setShowSaveDlg(false)}>
          <div className={styles.saveDlg} onClick={e => e.stopPropagation()}>
            <h3>Save Current Team</h3>
            <form onSubmit={handleSave}>
              <input
                className={styles.input}
                placeholder="Team name…"
                value={teamName}
                onChange={e => setTeamName(e.target.value)}
                autoFocus
              />
              <div className={styles.saveDlgActions}>
                <button type="button" className={styles.btnOutline} onClick={() => setShowSaveDlg(false)}>
                  Cancel
                </button>
                <button type="submit" className={styles.btn}>Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  )
}
