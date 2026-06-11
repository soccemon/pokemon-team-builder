// Reads the validation results from validateTeam() and renders them as a
// checklist of pass/fail items. Shows a summary line at the bottom indicating
// how many issues remain or confirming the team is tournament ready.

import { validateTeam } from '../../../services/validation'
import styles from './ValidationChecklist.module.css'

/**
 * Displays each validation rule as a ✓ or ✗ list item.
 * `team` is the six-slot array from App state (can contain null slots).
 * `validateTeam()` returns `{ checks, issueCount, ready }`:
 *   - checks: array of { id, label, pass }
 *   - issueCount: number of failing checks
 *   - ready: true when all checks pass
 */
export default function ValidationChecklist({ team }) {
  const { checks, issueCount, ready } = validateTeam(team)

  return (
    <div className={styles.wrap}>
      <ul className={styles.list}>
        {checks.map(c => (
          <li
            key={c.id}
            className={`${styles.item} ${c.pass ? styles.pass : styles.fail}`}
          >
            <span className={styles.icon}>{c.pass ? '✓' : '✗'}</span>
            {c.label}
          </li>
        ))}
      </ul>

      {/* Summary bar: green "tournament ready" or red "{n} issues to fix" */}
      <div className={`${styles.summary} ${ready ? styles.summaryReady : styles.summaryIssues}`}>
        {ready
          ? '🏆 Team is tournament ready!'
          : `${issueCount} issue${issueCount !== 1 ? 's' : ''} to fix`
        }
      </div>
    </div>
  )
}
