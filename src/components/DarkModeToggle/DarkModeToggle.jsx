// Simple button that toggles between light and dark mode.
// The actual theme switch happens in App.jsx via a data-theme attribute on <html>.

import styles from './DarkModeToggle.module.css'

export default function DarkModeToggle({ darkMode, onToggle }) {
  return (
    <button
      className={styles.toggle}
      onClick={onToggle}
      aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      title={darkMode ? 'Light mode' : 'Dark mode'}
    >
      {/* Sun = currently dark (click to go light), Moon = currently light (click to go dark) */}
      {darkMode ? '☀️' : '🌙'}
    </button>
  )
}
