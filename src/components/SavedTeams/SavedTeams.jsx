// Modal panel listing all saved teams with Load, Copy, Export, and Delete actions.
// Copy outputs the team in Pokémon Showdown paste format to the clipboard.
// Export downloads it as a .txt file. Both show a transient toast notification
// with a success or error message after the action completes.

import { useState, useCallback } from 'react'
import styles from './SavedTeams.module.css'

/**
 * Converts a hyphenated PokéAPI name to title case.
 * Used for Pokémon names, item names, move names, ability names, and nature names
 * when building the Showdown export string.
 * Example: 'choice-specs' → 'Choice Specs'
 */
function capWords(str) {
  return str.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

/**
 * Builds a Pokémon Showdown-compatible paste string from a team array.
 * Format (one block per Pokémon, blocks separated by blank lines):
 *   Pokémon Name @ Held Item
 *   Ability: AbilityName
 *   Nature Nature
 *   EVs: 4 HP / 252 Atk / 252 Spe
 *   - Move 1
 *   - Move 2
 *   …
 * Null slots and missing fields are omitted gracefully.
 */
function toShowdown(team) {
  return team.filter(Boolean).map(p => {
    const lines = []

    const name    = capWords(p.name || 'Unknown')
    const itemStr = p.item?.name ? ` @ ${capWords(p.item.name)}` : ''
    lines.push(name + itemStr)

    if (p.ability) lines.push(`Ability: ${capWords(p.ability)}`)
    if (p.nature)  lines.push(`${capWords(p.nature)} Nature`)

    // Map internal EV keys to Showdown stat labels
    const evMap = { hp: 'HP', atk: 'Atk', def: 'Def', spatk: 'SpA', spdef: 'SpD', spd: 'Spe' }
    const evParts = Object.entries(evMap)
      .filter(([k]) => p.evs?.[k] > 0)
      .map(([k, label]) => `${p.evs[k]} ${label}`)
    if (evParts.length > 0) lines.push(`EVs: ${evParts.join(' / ')}`)

    const moves = (p.moves || []).filter(Boolean)
    moves.forEach(m => lines.push(`- ${capWords(m)}`))

    return lines.join('\n')
  }).join('\n\n')
}

export default function SavedTeams({ savedTeams, onLoad, onDelete, onClose }) {
  // Toast state: { msg: string, ok: boolean } or null when hidden
  const [toast, setToast] = useState(null)

  /**
   * Shows a temporary toast notification.
   * Automatically clears after 2500ms. `ok` controls the color:
   * true = green success, false = red error.
   */
  const showToast = useCallback((msg, ok = true) => {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 2500)
  }, [])

  /**
   * Copies the team's Showdown paste to the clipboard.
   * Uses the modern navigator.clipboard API with a fallback to
   * document.execCommand('copy') for browsers that block clipboard access.
   */
  async function handleCopy(t) {
    const text = toShowdown(t.team)
    if (!text.trim()) {
      showToast('Team is empty — nothing to copy.', false)
      return
    }
    try {
      await navigator.clipboard.writeText(text)
      showToast('Copied to clipboard!')
    } catch {
      // Fallback: create an off-screen textarea, select its content, and execCommand
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.position = 'fixed'
        ta.style.opacity  = '0'
        document.body.appendChild(ta)
        ta.focus()
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
        showToast('Copied to clipboard!')
      } catch {
        showToast('Could not copy — try Export instead.', false)
      }
    }
  }

  /**
   * Downloads the team's Showdown paste as a .txt file.
   * Creates a Blob URL, triggers a click on a temporary <a> element,
   * then revokes the URL to free memory.
   */
  function handleExport(t) {
    const text = toShowdown(t.team)
    if (!text.trim()) {
      showToast('Team is empty — nothing to export.', false)
      return
    }
    try {
      const blob = new Blob([text], { type: 'text/plain' })
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href     = url
      a.download = `${t.name || 'team'}.txt`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      showToast(`Exported "${t.name || 'team'}.txt"`)
    } catch {
      showToast('Export failed.', false)
    }
  }

  return (
    <div className="modalBackdrop" onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>Saved Teams</h2>
          <button className={styles.close} onClick={onClose}>×</button>
        </div>

        <div className={styles.body}>
          {savedTeams.length === 0 ? (
            <div className={styles.empty}>No saved teams yet. Build a team and save it!</div>
          ) : (
            savedTeams.map(t => (
              <div key={t.id} className={styles.teamRow}>
                {/* Team name and member name list */}
                <div className={styles.teamInfo}>
                  <div className={styles.teamName}>{t.name}</div>
                  <div className={styles.teamMembers}>
                    {t.team.filter(Boolean).map((p, i) => (
                      <span key={i} className={styles.member}>{p.name}</span>
                    ))}
                    {t.team.filter(Boolean).length === 0 && (
                      <span className={styles.empty}>Empty team</span>
                    )}
                  </div>
                </div>
                {/* Action buttons: Copy, Export, Load, Delete */}
                <div className={styles.teamActions}>
                  <button className={styles.actionBtn} onClick={() => handleCopy(t)}>
                    Copy
                  </button>
                  <button className={styles.actionBtn} onClick={() => handleExport(t)}>
                    Export
                  </button>
                  <button className={styles.loadBtn} onClick={() => onLoad(t)}>
                    Load
                  </button>
                  <button className={styles.deleteBtn} onClick={() => onDelete(t.id)}>
                    ×
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Toast notification — positioned absolutely inside the modal */}
        {toast && (
          <div className={`${styles.toast} ${toast.ok ? styles.toastOk : styles.toastErr}`}>
            {toast.msg}
          </div>
        )}
      </div>
    </div>
  )
}
