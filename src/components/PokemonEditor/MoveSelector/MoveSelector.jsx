import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { fetchMove } from '../../../services/pokeapi'
import { TYPE_COLORS } from '../../../services/typeChart'
import styles from './MoveSelector.module.css'

const CATEGORY_ICONS = { physical: '⚔', special: '✦', status: '◎' }

function MoveDetail({ moveName }) {
  const [move, setMove] = useState(null)

  useEffect(() => {
    if (!moveName) { setMove(null); return }
    let cancelled = false
    fetchMove(moveName)
      .then(d => { if (!cancelled) setMove(d) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [moveName])

  if (!moveName || !move) return null

  return (
    <div className={styles.detail}>
      <span className={styles.moveType} style={{ background: TYPE_COLORS[move.type?.name] || '#aaa' }}>
        {move.type?.name}
      </span>
      <span className={styles.moveCategory} title={move.damage_class?.name}>
        {CATEGORY_ICONS[move.damage_class?.name] || '?'}
      </span>
      <span className={styles.movePower}>
        {move.power ? `${move.power} BP` : '—'}
      </span>
    </div>
  )
}

export default function MoveSelector({ index, value, options, onChange }) {
  const [query, setQuery] = useState(value || '')
  const [open, setOpen] = useState(false)
  const [dropPos, setDropPos] = useState({ top: 0, left: 0, width: 0 })
  const inputRef = useRef(null)
  const wrapRef = useRef(null)
  const didSelectRef = useRef(false)   // tracks whether a dropdown item was just clicked

  useEffect(() => {
    setQuery(value || '')
  }, [value])

  // Close on outside click
  useEffect(() => {
    function handler(e) {
      if (!wrapRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const filtered = query.length < 1
    ? options.slice(0, 80)
    : options.filter(m => m.includes(query.toLowerCase())).slice(0, 80)

  function openDropdown() {
    if (!inputRef.current) return
    const rect = inputRef.current.getBoundingClientRect()
    setDropPos({ top: rect.bottom + 2, left: rect.left, width: rect.width })
    setOpen(true)
  }

  function select(name) {
    didSelectRef.current = true
    setQuery(name)
    setOpen(false)
    onChange(name)
  }

  function clear(e) {
    e.stopPropagation()
    didSelectRef.current = true
    setQuery('')
    onChange(null)
    setOpen(false)
  }

  // On blur: reset typed text unless the user just picked from the dropdown
  function handleBlur() {
    setTimeout(() => {
      if (didSelectRef.current) {
        didSelectRef.current = false
        return
      }
      // No selection made — revert display to the last confirmed value
      setQuery(value || '')
    }, 150)
  }

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <div className={styles.row}>
        <div className={styles.inputWrap}>
          <input
            ref={inputRef}
            className={styles.input}
            placeholder={`Move ${index + 1}…`}
            value={query}
            onChange={e => { setQuery(e.target.value); setOpen(true) }}
            onFocus={openDropdown}
            onBlur={handleBlur}
          />
          {value && (
            <button className={styles.clear} onMouseDown={clear} aria-label="Clear move">×</button>
          )}
        </div>
        <MoveDetail moveName={value} />
      </div>

      {open && filtered.length > 0 && createPortal(
        <ul
          className={styles.dropdown}
          style={{ top: dropPos.top, left: dropPos.left, width: dropPos.width }}
        >
          {filtered.map(m => (
            <li
              key={m}
              className={styles.option}
              onMouseDown={e => { e.preventDefault(); select(m) }}
            >
              {m}
            </li>
          ))}
        </ul>,
        document.body
      )}
    </div>
  )
}
