// Full-screen search modal for picking a Pokémon to add to the team.
// Loads the complete list of ~1350 Pokémon (including megas and alternate forms)
// and renders them as lazy-loaded cards using IntersectionObserver so that
// API requests are only made for cards actually visible in the viewport.

import { useState, useEffect, useRef } from 'react'
import { fetchAllPokemonList, fetchPokemon } from '../../services/pokeapi'
import { TYPE_COLORS } from '../../services/typeChart'
import styles from './PokemonSearchModal.module.css'

/** Colored type pill shown on each result card. */
function TypeBadge({ type }) {
  return (
    <span className={styles.type} style={{ background: TYPE_COLORS[type] || '#aaa' }}>
      {type}
    </span>
  )
}

/**
 * A single search result card.
 * Uses IntersectionObserver to defer the fetchPokemon() call until the card scrolls
 * within 120px of the viewport — avoids firing 1350 requests all at once.
 * Shows a skeleton placeholder until the API data arrives.
 */
function ResultCard({ name, onClick }) {
  const [pokemon, setPokemon]   = useState(null)
  const [visible, setVisible]   = useState(false)
  const ref = useRef(null)

  // Start observing once the card mounts; disconnect after first intersection
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); observer.disconnect() } },
      { rootMargin: '120px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Fetch Pokémon data once the card is visible
  useEffect(() => {
    if (!visible) return
    let cancelled = false
    fetchPokemon(name)
      .then(d => { if (!cancelled) setPokemon(d) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [visible, name])

  // Before data arrives, show a skeleton with the name already visible
  if (!pokemon) {
    return (
      <div ref={ref} className={styles.card}>
        <div className={`skeleton ${styles.skeletonSprite}`} />
        <div className={styles.cardInfo}>
          <div className={styles.cardNamePlain}>{name}</div>
          <div className={`skeleton ${styles.skeletonType}`} />
        </div>
      </div>
    )
  }

  // Clicking a card passes the full Pokémon data object up to the parent
  return (
    <div
      ref={ref}
      className={styles.card}
      onClick={() => onClick(pokemon)}
      role="button"
      tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && onClick(pokemon)}
    >
      <img
        src={pokemon.sprites?.front_default}
        alt={name}
        className={styles.sprite}
      />
      <div className={styles.cardInfo}>
        <div className={styles.cardName}>{name}</div>
        <div className={styles.types}>
          {pokemon.types?.map(t => <TypeBadge key={t.type.name} type={t.type.name} />)}
        </div>
      </div>
    </div>
  )
}

export default function PokemonSearchModal({ onSelect, onClose }) {
  const [query, setQuery]           = useState('')
  const [allPokemon, setAllPokemon] = useState([])
  const [listLoading, setListLoading] = useState(true)
  const inputRef = useRef(null)

  // Load the full grouped Pokémon list on mount; auto-focus the search input
  useEffect(() => {
    fetchAllPokemonList()
      .then(list => { setAllPokemon(list); setListLoading(false) })
      .catch(() => setListLoading(false))
    inputRef.current?.focus()
  }, [])

  // Filter by name substring (case-insensitive); show everything when query is empty
  const trimmed  = query.trim().toLowerCase()
  const filtered = trimmed.length < 1
    ? allPokemon
    : allPokemon.filter(p => p.name.includes(trimmed))

  return (
    <div className="modalBackdrop" onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>Choose a Pokémon</h2>
          <button className={styles.close} onClick={onClose} aria-label="Close">×</button>
        </div>

        {/* Search bar with live result count */}
        <div className={styles.searchWrap}>
          <input
            ref={inputRef}
            className={styles.search}
            placeholder="Search Pokémon name…"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          {!listLoading && (
            <span className={styles.count}>{filtered.length.toLocaleString()}</span>
          )}
        </div>

        {/* Scrollable result grid */}
        <div className={styles.results}>
          {listLoading ? (
            <div className={styles.loading}>Loading Pokémon list…</div>
          ) : filtered.length === 0 ? (
            <div className={styles.empty}>No Pokémon found for "{query}"</div>
          ) : (
            filtered.map(p => (
              <ResultCard key={p.name} name={p.name} onClick={onSelect} />
            ))
          )}
        </div>
      </div>
    </div>
  )
}
