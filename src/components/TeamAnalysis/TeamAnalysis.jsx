import TypeDefenseChart from './TypeDefenseChart/TypeDefenseChart'
import ValidationChecklist from './ValidationChecklist/ValidationChecklist'
import styles from './TeamAnalysis.module.css'

export default function TeamAnalysis({ team }) {
  return (
    <aside className={styles.aside}>
      <section className={styles.card}>
        <h2 className={styles.heading}>Type Defense</h2>
        <TypeDefenseChart team={team} />
      </section>

      <section className={styles.card}>
        <h2 className={styles.heading}>Team Validation</h2>
        <ValidationChecklist team={team} />
      </section>
    </aside>
  )
}
