import styles from './DarkModeToggle.module.css'

export default function DarkModeToggle({ darkMode, onToggle }) {
  return (
    <button
      className={styles.toggle}
      onClick={onToggle}
      aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      title={darkMode ? 'Light mode' : 'Dark mode'}
    >
      {darkMode ? '☀️' : '🌙'}
    </button>
  )
}
