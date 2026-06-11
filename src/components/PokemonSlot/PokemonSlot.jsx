// A single slot in the team grid.
// Renders either an empty "Add Pokémon" placeholder or a filled card
// showing the Pokémon's sprite, types, moves, ability, nature, and item.

import { TYPE_COLORS } from '../../services/typeChart'
import styles from './PokemonSlot.module.css'

/** Small colored pill showing a single type name. */
function TypeBadge({ type }) {
  return (
    <span
      className={styles.typeBadge}
      style={{ background: TYPE_COLORS[type] || '#aaa' }}
    >
      {type}
    </span>
  )
}

export default function PokemonSlot({ index, pokemon, onClick, onEdit, onRemove }) {
  // Empty slot: clicking anywhere opens the search modal
  if (!pokemon) {
    return (
      <div
        className={styles.emptySlot}
        onClick={onClick}
        role="button"
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && onClick()}
      >
        <div className={styles.addIcon}>+</div>
        <div className={styles.addLabel}>Add Pokémon</div>
      </div>
    )
  }

  const sprite = pokemon.sprites?.front_default
  const types  = pokemon.types || []

  // Filter out empty move slots (null) for display purposes
  const moves  = (pokemon.moves || []).filter(Boolean)

  return (
    <div className={`${styles.slot} fadeIn`}>
      {/* Clickable area opens the editor for this slot */}
      <div
        className={styles.info}
        onClick={onEdit}
        role="button"
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && onEdit()}
      >
        <div className={styles.spriteWrap}>
          {sprite
            ? <img src={sprite} alt={pokemon.name} className={styles.sprite} />
            : <div className={styles.spritePlaceholder} />
          }
        </div>

        <div className={styles.details}>
          <div className={styles.name}>{pokemon.name}</div>

          <div className={styles.types}>
            {types.map(t => <TypeBadge key={t.type.name} type={t.type.name} />)}
          </div>

          {/* Show confirmed moves as small chips */}
          {moves.length > 0 && (
            <div className={styles.moves}>
              {moves.map((m, i) => (
                <span key={i} className={styles.move}>{m}</span>
              ))}
            </div>
          )}

          {/* Meta row: ability, nature, held item */}
          <div className={styles.meta}>
            {pokemon.ability && (
              <span className={styles.metaItem}>
                Ability: {pokemon.ability.replace(/-/g, ' ')}
              </span>
            )}
            {pokemon.nature && (
              <span className={styles.metaItem}>Nature: {pokemon.nature}</span>
            )}
            {pokemon.item?.name && (
              <span className={styles.metaItem}>Item: {pokemon.item.name}</span>
            )}
          </div>
        </div>
      </div>

      {/* Action bar at the bottom of the card */}
      <div className={styles.slotActions}>
        <button className={styles.editBtn} onClick={onEdit}>Edit</button>
        <button
          className={styles.removeBtn}
          onClick={e => { e.stopPropagation(); onRemove() }}
        >
          ×
        </button>
      </div>
    </div>
  )
}
