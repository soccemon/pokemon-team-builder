// Container for the two team analysis panels shown below the team grid.
// Renders side-by-side at ≥700px (type chart left, validation checklist right)
// and stacks vertically on narrow screens.

import TypeDefenseChart from './TypeDefenseChart/TypeDefenseChart'
import ValidationChecklist from './ValidationChecklist/ValidationChecklist'
import styles from './TeamAnalysis.module.css'

/**
 * Wraps TypeDefenseChart and ValidationChecklist in a two-column layout.
 * `team` is the six-slot array from App state (slots can be null for empty slots).
 * Both children handle filtering out null slots internally.
 */
export default function TeamAnalysis({ team }) {
  return (
    <section className={styles.section}>
      <div className={styles.row}>
        {/* Type Coverage chart: 18 attacking types × each team member */}
        <div className={styles.card}>
          <h2 className={styles.heading}>Type Coverage</h2>
          <TypeDefenseChart team={team} />
        </div>

        {/* Validation checklist: shows pass/fail for each tournament rule */}
        <div className={styles.card}>
          <h2 className={styles.heading}>Team Validation</h2>
          <ValidationChecklist team={team} />
        </div>
      </div>
    </section>
  )
}
