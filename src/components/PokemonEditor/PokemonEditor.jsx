import { useState, useEffect } from 'react'
import { fetchPokemon, getLatestMoves, deriveBaseName } from '../../services/pokeapi'
import { TYPE_COLORS } from '../../services/typeChart'
import MoveSelector from './MoveSelector/MoveSelector'
import NatureSelector from './NatureSelector/NatureSelector'
import ItemSelector from './ItemSelector/ItemSelector'
import EVSpread from './EVSpread/EVSpread'
import AbilitySelector from './AbilitySelector/AbilitySelector'
import BaseStats from './BaseStats/BaseStats'
import styles from './PokemonEditor.module.css'

function TypeBadge({ type }) {
  return (
    <span className={styles.type} style={{ background: TYPE_COLORS[type] || '#aaa' }}>
      {type}
    </span>
  )
}

export default function PokemonEditor({ slotIndex, initialData, onConfirm, onClose }) {
  const [pokemon, setPokemon] = useState(null)
  const [loading, setLoading] = useState(true)
  const [learnset, setLearnset] = useState([])

  const [moves, setMoves] = useState(initialData?.moves || [null, null, null, null])
  const [nature, setNature] = useState(initialData?.nature || null)
  const [item, setItem] = useState(initialData?.item || null)
  const [evs, setEvs] = useState(initialData?.evs || { hp: 0, atk: 0, def: 0, spatk: 0, spdef: 0, spd: 0 })
  const [ability, setAbility] = useState(initialData?.ability || null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    fetchPokemon(initialData.name)
      .then(async d => {
        if (cancelled) return
        let moves = getLatestMoves(d)

        // Alternate forms (megas, regionals, etc.) often have no learnset in the
        // API — fall back to the base form's moves so the selector isn't empty.
        if (moves.length === 0) {
          const baseName = deriveBaseName(initialData.name)
          if (baseName) {
            try {
              const baseData = await fetchPokemon(baseName)
              if (!cancelled) moves = getLatestMoves(baseData)
            } catch {}
          }
        }

        if (!cancelled) {
          setPokemon(d)
          setLearnset(moves)
          setLoading(false)
        }
      })
      .catch(() => { if (!cancelled) setLoading(false) })

    return () => { cancelled = true }
  }, [initialData.name])

  function setMove(index, value) {
    setMoves(prev => {
      const next = [...prev]
      next[index] = value
      return next
    })
  }

  function handleConfirm() {
    const resolved = pokemon || initialData
    const data = {
      name: resolved.name,
      sprites: { front_default: resolved.sprites?.front_default ?? null },
      types: resolved.types ?? [],
      moves,
      nature,
      item,
      evs,
      ability,
    }
    onConfirm(data)
  }

  const sprite = pokemon?.sprites?.front_default || initialData?.sprites?.front_default
  const types = pokemon?.types || initialData?.types || []
  const abilities = pokemon?.abilities || []
  const stats = pokemon?.stats || null

  return (
    <div className="modalBackdrop" onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.pokemonHeader}>
            {loading ? (
              <div className={`skeleton ${styles.skeletonSprite}`} />
            ) : sprite ? (
              <img src={sprite} alt={initialData.name} className={styles.sprite} />
            ) : null}
            <div>
              <h2 className={styles.name}>{initialData.name}</h2>
              <div className={styles.types}>
                {types.map(t => <TypeBadge key={t.type.name} type={t.type.name} />)}
              </div>
            </div>
          </div>
          <button className={styles.close} onClick={onClose}>×</button>
        </div>

        <div className={styles.body}>
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Moves</h3>
            <div className={styles.moves}>
              {[0, 1, 2, 3].map(i => (
                <MoveSelector
                  key={i}
                  index={i}
                  value={moves[i]}
                  options={learnset}
                  onChange={v => setMove(i, v)}
                />
              ))}
            </div>
          </section>

          {stats && (
            <section className={styles.section}>
              <h3 className={styles.sectionTitle}>Base Stats</h3>
              <BaseStats stats={stats} />
            </section>
          )}

          {abilities.length > 0 && (
            <section className={styles.section}>
              <h3 className={styles.sectionTitle}>Ability</h3>
              <AbilitySelector abilities={abilities} value={ability} onChange={setAbility} />
            </section>
          )}

          <div className={styles.twoCol}>
            <section className={styles.section}>
              <h3 className={styles.sectionTitle}>Nature</h3>
              <NatureSelector value={nature} onChange={setNature} />
            </section>

            <section className={styles.section}>
              <h3 className={styles.sectionTitle}>Held Item</h3>
              <ItemSelector value={item} onChange={setItem} />
            </section>
          </div>

          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Stat Points</h3>
            <EVSpread evs={evs} onChange={setEvs} />
          </section>
        </div>

        <div className={styles.footer}>
          <button className={styles.cancel} onClick={onClose}>Cancel</button>
          <button className={styles.confirm} onClick={handleConfirm}>
            Confirm Pokémon
          </button>
        </div>
      </div>
    </div>
  )
}
