// Searchable move dropdown for a single move slot.
//
// Key design decisions:
//  - The dropdown is rendered via createPortal into document.body with position:fixed
//    so it escapes any overflow:hidden ancestors in the editor modal.
//  - A didSelectRef tracks whether the user just picked an option so the blur handler
//    doesn't revert the query to the previous value immediately after a selection.
//  - Keyboard navigation (Arrow keys, Enter, Escape) is handled on the text input so
//    focus never needs to leave the input while browsing the list.
//  - A tooltip portal shows move details (type, category, BP, description) on hover
//    or keyboard focus, fetched lazily from PokéAPI (already cached after first load).

import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { fetchMove } from '../../../services/pokeapi'
import { TYPE_COLORS } from '../../../services/typeChart'
import styles from './MoveSelector.module.css'

const CATEGORY_ICONS = { physical: '⚔', special: '✦', status: '◎' }
const TOOLTIP_W = 248 // fixed tooltip width in pixels, used for left/right positioning logic

/**
 * Finds the most recent English flavor text entry for a move.
 * PokéAPI returns entries for many game versions; we take the last English one.
 * Replaces form-feed and newline characters that appear in raw API strings.
 */
function englishFlavor(entries) {
  if (!entries?.length) return null
  const en = entries.filter(e => e.language.name === 'en')
  return en.length ? en[en.length - 1].flavor_text.replace(/[\f\n]/g, ' ') : null
}

/**
 * Tooltip card rendered into document.body via portal.
 * Positioned to the right of the hovered/active list item (falls back to the left
 * if there isn't enough space on the right side of the viewport).
 * pointer-events:none so it doesn't interfere with mouse events on the list.
 */
function MoveTooltip({ moveName, pos }) {
  const [move, setMove] = useState(null)

  // Fetch move detail whenever the highlighted move changes
  useEffect(() => {
    if (!moveName) { setMove(null); return }
    let cancelled = false
    setMove(null) // clear stale data immediately so the loading text appears
    fetchMove(moveName).then(d => { if (!cancelled) setMove(d) }).catch(() => {})
    return () => { cancelled = true }
  }, [moveName])

  if (!pos || !moveName) return null

  const desc = englishFlavor(move?.flavor_text_entries)

  return createPortal(
    <div className={styles.tooltip} style={{ top: pos.top, left: pos.left }}>
      <div className={styles.ttName}>{moveName.replace(/-/g, ' ')}</div>
      {move ? (
        <>
          {/* Type badge, category icon, and base power on one line */}
          <div className={styles.ttMeta}>
            {move.type?.name && (
              <span className={styles.ttType} style={{ background: TYPE_COLORS[move.type.name] || '#aaa' }}>
                {move.type.name}
              </span>
            )}
            {move.damage_class?.name && (
              <span className={styles.ttCat} title={move.damage_class.name}>
                {CATEGORY_ICONS[move.damage_class.name]}
              </span>
            )}
            <span className={styles.ttPower}>
              {move.power ? `${move.power} BP` : '—'}
            </span>
          </div>
          {desc && <p className={styles.ttDesc}>{desc}</p>}
        </>
      ) : (
        <div className={styles.ttLoading}>Loading…</div>
      )}
    </div>,
    document.body
  )
}

/**
 * Inline detail strip shown to the right of the input for the confirmed move.
 * Separate from the tooltip — this is always visible once a move is selected.
 */
function MoveDetail({ moveName }) {
  const [move, setMove] = useState(null)

  useEffect(() => {
    if (!moveName) { setMove(null); return }
    let cancelled = false
    fetchMove(moveName).then(d => { if (!cancelled) setMove(d) }).catch(() => {})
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
  const [query, setQuery]           = useState(value || '')
  const [open, setOpen]             = useState(false)
  const [dropPos, setDropPos]       = useState({ top: 0, left: 0, width: 0 })
  const [activeIndex, setActiveIndex] = useState(-1) // currently highlighted option (-1 = none)
  const [tooltip, setTooltip]       = useState(null) // { moveName, top, left } or null

  const inputRef     = useRef(null)
  const wrapRef      = useRef(null)
  const listRef      = useRef(null)

  // Set to true synchronously inside select() so the blur handler's 150ms timeout
  // can check it and skip reverting the query to the previous value.
  const didSelectRef = useRef(false)

  // Keep the input text in sync when the parent resets the value (e.g. loading a saved team)
  useEffect(() => { setQuery(value ? value.replace(/-/g, ' ') : '') }, [value])

  // Close the dropdown when the user clicks outside the component
  useEffect(() => {
    function handler(e) {
      if (!wrapRef.current?.contains(e.target)) {
        setOpen(false)
        setTooltip(null)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Normalize dashes to spaces so "close combat" matches "close-combat"
  const normalizedQuery = query.toLowerCase().replace(/-/g, ' ')
  const filtered = query.length < 1
    ? options.slice(0, 80)
    : options.filter(m => m.replace(/-/g, ' ').includes(normalizedQuery)).slice(0, 80)

  // Reset the highlighted index whenever the visible list changes
  useEffect(() => { setActiveIndex(-1) }, [query])

  // Scroll the highlighted item into view and update the tooltip when keyboard nav changes it
  useEffect(() => {
    if (!open || activeIndex < 0 || !listRef.current) return
    const items = listRef.current.querySelectorAll('li')
    const el = items[activeIndex]
    if (!el) return
    el.scrollIntoView({ block: 'nearest' })
    positionTooltip(filtered[activeIndex], el)
  }, [activeIndex, open])

  // Hide the tooltip whenever the dropdown closes
  useEffect(() => { if (!open) setTooltip(null) }, [open])

  /**
   * Measures the input's position and opens the dropdown directly below it.
   * Uses getBoundingClientRect() so the position is correct even if the modal has scrolled.
   */
  function openDropdown() {
    if (!inputRef.current) return
    const rect = inputRef.current.getBoundingClientRect()
    setDropPos({ top: rect.bottom + 2, left: rect.left, width: rect.width })
    setOpen(true)
  }

  /**
   * Calculates and sets the tooltip position relative to a list item element.
   * Prefers showing the tooltip to the right; falls back to the left if there isn't
   * enough horizontal space in the viewport.
   */
  function positionTooltip(moveName, el) {
    const rect      = el.getBoundingClientRect()
    const rightEdge = rect.right + 12 + TOOLTIP_W
    const left      = rightEdge <= window.innerWidth
      ? rect.right + 12
      : rect.left - TOOLTIP_W - 12
    const top = Math.max(8, Math.min(rect.top, window.innerHeight - 220))
    setTooltip({ moveName, top, left })
  }

  /** Confirms a move selection, closing the dropdown and notifying the parent. */
  function select(name) {
    didSelectRef.current = true // signal to handleBlur that a selection was made
    setQuery(name.replace(/-/g, ' '))
    setOpen(false)
    setActiveIndex(-1)
    setTooltip(null)
    onChange(name)
  }

  /** Clears the current move selection. */
  function clear(e) {
    e.stopPropagation()
    didSelectRef.current = true
    setQuery('')
    setOpen(false)
    setActiveIndex(-1)
    setTooltip(null)
    onChange(null)
  }

  /**
   * Reverts the input text if the user blurs without selecting anything.
   * The 150ms delay gives onMouseDown on list items time to fire first
   * (mousedown fires before blur; the ref is set synchronously in select()).
   */
  function handleBlur() {
    setTimeout(() => {
      if (didSelectRef.current) { didSelectRef.current = false; return }
      // No selection — revert to the last confirmed value
      setQuery(value ? value.replace(/-/g, ' ') : '')
      setActiveIndex(-1)
      setTooltip(null)
    }, 150)
  }

  /** Handles Arrow keys (navigate list), Enter (confirm), and Escape (close). */
  function handleKeyDown(e) {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        if (!open) { openDropdown(); setActiveIndex(0); return }
        setActiveIndex(i => Math.min(i + 1, filtered.length - 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        if (!open) return
        setActiveIndex(i => Math.max(i - 1, 0))
        break
      case 'Enter':
        if (!open || activeIndex < 0) return
        e.preventDefault()
        select(filtered[activeIndex])
        break
      case 'Escape':
        if (!open) return
        e.preventDefault()
        didSelectRef.current = true // prevent blur handler from running after this
        setOpen(false)
        setActiveIndex(-1)
        setTooltip(null)
        setQuery(value ? value.replace(/-/g, ' ') : '')
        break
    }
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
            onKeyDown={handleKeyDown}
            role="combobox"
            aria-expanded={open}
            aria-autocomplete="list"
          />
          {value && (
            <button className={styles.clear} onMouseDown={clear} aria-label="Clear move">×</button>
          )}
        </div>
        {/* Inline type/category/BP strip for the confirmed move */}
        <MoveDetail moveName={value} />
      </div>

      {/* Dropdown portalled to document.body to escape overflow clipping */}
      {open && filtered.length > 0 && createPortal(
        <ul
          ref={listRef}
          className={styles.dropdown}
          style={{ top: dropPos.top, left: dropPos.left, width: dropPos.width }}
          role="listbox"
        >
          {filtered.map((m, i) => (
            <li
              key={m}
              role="option"
              aria-selected={i === activeIndex}
              className={`${styles.option} ${i === activeIndex ? styles.active : ''}`}
              onMouseDown={e => { e.preventDefault(); select(m) }}
              onMouseEnter={e => { setActiveIndex(i); positionTooltip(m, e.currentTarget) }}
              onMouseLeave={() => { setActiveIndex(-1); setTooltip(null) }}
            >
              {m.replace(/-/g, ' ')}
            </li>
          ))}
        </ul>,
        document.body
      )}

      {/* Tooltip portalled to document.body — appears on hover or keyboard focus */}
      <MoveTooltip moveName={tooltip?.moveName} pos={tooltip} />
    </div>
  )
}
