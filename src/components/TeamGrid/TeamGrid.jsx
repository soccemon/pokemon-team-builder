// Renders the six-slot team grid and coordinates the search → editor flow.
// State machine: a slot click either opens the search modal (empty slot)
// or jumps straight to the editor (filled slot).

import { useState } from 'react'
import PokemonSlot from '../PokemonSlot/PokemonSlot'
import PokemonSearchModal from '../PokemonSearchModal/PokemonSearchModal'
import PokemonEditor from '../PokemonEditor/PokemonEditor'
import styles from './TeamGrid.module.css'

export default function TeamGrid({ team, onUpdate, onRemove, onClear }) {
  // Which slot index is currently being searched (null = search closed)
  const [searchSlot, setSearchSlot] = useState(null)

  // Which slot index is being edited and what its current data is
  const [editingSlot, setEditingSlot] = useState(null)
  const [editingPokemon, setEditingPokemon] = useState(null)

  /**
   * Called when the user clicks a slot card.
   * Empty slots open the search modal; filled slots open the editor directly.
   */
  function handleSlotClick(index) {
    if (team[index]) {
      setEditingSlot(index)
      setEditingPokemon(team[index])
    } else {
      setSearchSlot(index)
    }
  }

  /** Opens the editor for a slot that already has a Pokémon (Edit button on the card). */
  function handleEdit(index) {
    setEditingSlot(index)
    setEditingPokemon(team[index])
  }

  /** Called when the editor's Confirm button is pressed — propagates the updated Pokémon up. */
  function handleConfirm(pokemon) {
    onUpdate(editingSlot, pokemon)
    setEditingSlot(null)
    setEditingPokemon(null)
  }

  /**
   * Called by the search modal when the user picks a Pokémon.
   * If the same species is already in this slot, its existing customisation
   * (moves, nature, etc.) is preserved. Otherwise the slot is initialised with defaults.
   * Closes the search modal and immediately opens the editor for the chosen Pokémon.
   */
  function handleSearchThenEdit(index, pokemon) {
    const existing = team[index]
    const base = existing?.name === pokemon.name ? existing : {
      ...pokemon,
      moves:  [null, null, null, null],
      nature: null,
      item:   null,
      evs:    { hp: 0, atk: 0, def: 0, spatk: 0, spdef: 0, spd: 0 },
    }
    setSearchSlot(null)
    setEditingSlot(index)
    setEditingPokemon(base)
  }

  return (
    <section className={styles.section}>
      <div className={styles.headingRow}>
        <h2 className={styles.heading}>Your Team</h2>
        {team.some(p => p !== null) && (
          <button className={styles.clearAll} onClick={onClear}>Clear All</button>
        )}
      </div>

      {/* Six slot cards — empty slots show a "+" button, filled slots show the Pokémon */}
      <div className={styles.grid}>
        {team.map((pokemon, i) => (
          <PokemonSlot
            key={i}
            index={i}
            pokemon={pokemon}
            onClick={() => handleSlotClick(i)}
            onEdit={() => handleEdit(i)}
            onRemove={() => onRemove(i)}
          />
        ))}
      </div>

      {/* Search modal — rendered only when a slot is being searched */}
      {searchSlot !== null && (
        <PokemonSearchModal
          onSelect={pkmn => handleSearchThenEdit(searchSlot, pkmn)}
          onClose={() => setSearchSlot(null)}
        />
      )}

      {/* Editor modal — rendered only when a slot is being edited */}
      {editingSlot !== null && editingPokemon && (
        <PokemonEditor
          slotIndex={editingSlot}
          initialData={editingPokemon}
          onConfirm={handleConfirm}
          onClose={() => { setEditingSlot(null); setEditingPokemon(null) }}
        />
      )}
    </section>
  )
}
