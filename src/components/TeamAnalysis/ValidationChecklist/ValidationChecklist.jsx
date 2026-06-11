import { validateTeam } from '../../../services/validation'
import styles from './ValidationChecklist.module.css'

export default function ValidationChecklist({ team }) {
  const { checks, issueCount, ready } = validateTeam(team)

  return (
    <div className={styles.wrap}>
      <ul className={styles.list}>
        {checks.map(c => (
          <li key={c.id} className={`${styles.item} ${c.pass ? styles.pass : styles.fail}`}>
            <span className={styles.icon}>{c.pass ? '✓' : '✗'}</span>
            {c.label}
          </li>
        ))}
      </ul>
      <div className={`${styles.summary} ${ready ? styles.summaryReady : styles.summaryIssues}`}>
        {ready
          ? '🏆 Team is tournament ready!'
          : `${issueCount} issue${issueCount !== 1 ? 's' : ''} to fix`
        }
      </div>
    </div>
  )
}
