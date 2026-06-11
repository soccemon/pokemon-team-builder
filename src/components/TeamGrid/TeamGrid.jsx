import { useState } from 'react'
import PokemonSlot from '../PokemonSlot/PokemonSlot'
import PokemonSearchModal from '../PokemonSearchModal/PokemonSearchModal'
import PokemonEditor from '../PokemonEditor/PokemonEditor'
import styles from './TeamGrid.module.css'

export default function TeamGrid({ team, onUpdate, onRemove }) {
  const [searchSlot, setSearchSlot] = useState(null)
  const [editingSlot, setEditingSlot] = useState(null)
  const [editingPokemon, setEditingPokemon] = useState(null)

  function handleSlotClick(index) {
    if (team[index]) {
      setEditingSlot(index)
      setEditingPokemon(team[index])
    } else {
      setSearchSlot(index)
    }
  }

  function handleEdit(index) {
    setEditingSlot(index)
    setEditingPokemon(team[index])
  }

  function handleConfirm(pokemon) {
    onUpdate(editingSlot, pokemon)
    setEditingSlot(null)
    setEditingPokemon(null)
  }

  function handleSearchThenEdit(index, pokemon) {
    // Called from search modal after selection
    const existing = team[index]
    const base = existing?.name === pokemon.name ? existing : {
      ...pokemon,
      moves: [null, null, null, null],
      nature: null,
      item: null,
      evs: { hp: 0, atk: 0, def: 0, spatk: 0, spdef: 0, spd: 0 }
    }
    setSearchSlot(null)
    setEditingSlot(index)
    setEditingPokemon(base)
  }

  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>Your Team</h2>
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

      {searchSlot !== null && (
        <PokemonSearchModal
          onSelect={pkmn => handleSearchThenEdit(searchSlot, pkmn)}
          onClose={() => setSearchSlot(null)}
        />
      )}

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
