import { useState, useEffect, useRef, useCallback } from 'react'
import { fetchAllPokemonList, fetchPokemon } from '../../services/pokeapi'
import { TYPE_COLORS } from '../../services/typeChart'
import styles from './PokemonSearchModal.module.css'

function TypeBadge({ type }) {
  return (
    <span className={styles.type} style={{ background: TYPE_COLORS[type] || '#aaa' }}>
      {type}
    </span>
  )
}

// Fetches only when the card scrolls into the viewport
function ResultCard({ name, onClick }) {
  const [pokemon, setPokemon] = useState(null)
  const [visible, setVisible] = useState(false)
  const ref = useRef(null)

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

  useEffect(() => {
    if (!visible) return
    let cancelled = false
    fetchPokemon(name)
      .then(d => { if (!cancelled) setPokemon(d) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [visible, name])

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

  return (
    <div ref={ref} className={styles.card} onClick={() => onClick(pokemon)} role="button" tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && onClick(pokemon)}>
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
  const [query, setQuery] = useState('')
  const [allPokemon, setAllPokemon] = useState([])
  const [listLoading, setListLoading] = useState(true)
  const inputRef = useRef(null)

  useEffect(() => {
    fetchAllPokemonList()
      .then(list => { setAllPokemon(list); setListLoading(false) })
      .catch(() => setListLoading(false))
    inputRef.current?.focus()
  }, [])

  const trimmed = query.trim().toLowerCase()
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
