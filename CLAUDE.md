# TeamDex — Claude Context

## What this is
A competitive Pokémon team builder called **TeamDex**. Inspired by Pokémon Champions (a custom game), not strictly Gen 9 standard. The UI uses a red/white Pokémon-inspired design (`#CC0000`).

## Dev commands
```
npm run dev      # start Vite dev server (usually :5173, falls back to :5175+)
npm run build    # production build
npm run preview  # preview production build
```

No test runner. Use Playwright for verification (`npx playwright ...`).

## Stack
- React 18 + Vite, **CSS Modules only** — no Tailwind, no UI libraries
- Data exclusively from **PokéAPI** (`https://pokeapi.co/api/v2`)
- No backend — everything runs in the browser

## Data & caching
All PokéAPI responses are cached in `localStorage` indefinitely.

| Cache key | Content |
|---|---|
| `teamdex_cache_<url>` | Raw PokéAPI response for that URL |
| `teamdex_cache_all_pokemon_list_v2` | Full grouped Pokémon list (1350 entries) |
| `teamdex_cache_all_natures` | All 25 natures |
| `teamdex_cache_all_items` | All items (flat list) |
| `teamdex_current_team` | Active team (6 slots, nulls for empty) |
| `teamdex_saved_teams` | Array of saved team entries |
| `teamdex_dark` | Dark mode boolean |

**Every `localStorage.setItem` must be wrapped in try/catch.** QuotaExceededError thrown inside a React state setter or useEffect causes a white screen that React cannot recover from.

## Saved Pokémon data shape
`handleConfirm` in `PokemonEditor` saves only these 8 fields — never the full API blob:
```js
{
  name,       // string, hyphenated lowercase ("gardevoir-mega")
  sprites,    // { front_default: url | null }
  types,      // [{ type: { name } }, ...]  — raw PokéAPI shape
  moves,      // [string|null, string|null, string|null, string|null]
  nature,     // string | null ("modest")
  item,       // { name, url } | null
  evs,        // { hp, atk, def, spatk, spdef, spd } — all numbers
  ability,    // string | null ("synchronize")
}
```

Adding new fields to the editor must also be added here and in `PokemonSlot` display logic.

## Pokémon list rules
- **All Pokémon** are shown, not just Gen 9. If not in Gen 9, the latest gen learnset is used.
- Alternate forms (megas, regionals, gigantimax) have IDs ≥ 10000; base forms < 10000.
- `groupForms()` in `pokeapi.js` inserts alternates immediately after their base in the list using longest-prefix matching.
- Megas (and most alternate forms) have empty `moves` arrays in PokéAPI. `PokemonEditor` detects `moves.length === 0` and falls back to the base form's learnset via `deriveBaseName()` + a second `fetchPokemon()` call.

## Learnset selection
`getLatestMoves(pokemonData)` walks `VERSION_GROUP_PRIORITY` (newest first, starting at `scarlet-violet`) and returns moves from the highest-priority version group the Pokémon appears in. Falls back to all moves alphabetically if none match.

## Move dropdown
`MoveSelector` uses `createPortal` to render the dropdown into `document.body` (`position: fixed`) to escape `overflow` clipping. `getBoundingClientRect()` positions it. A `didSelectRef` ref prevents the blur handler from reverting the query when a user clicks an option.

## Stat points (EVs)
Called **Stat Points** in the UI. Max total is `66` (`MAX_SP_TOTAL` in `config.js`), matching Pokémon Champions — not the standard 508/252 system.

## Styling conventions
- CSS custom properties defined in `src/styles/globals.css`. Dark mode via `data-theme="dark"` on `<html>`.
- Global utility classes (`.modalBackdrop`, `.skeleton`, `.fadeIn`) are in `globals.css` — use them directly, no import needed.
- Each component has its own `ComponentName.module.css`. Never use inline styles except for dynamic values (type colors, stat bar widths).
- Primary color: `var(--red)` = `#CC0000`.

## Key files
| File | Purpose |
|---|---|
| `src/config.js` | App-wide constants (`MAX_SP_TOTAL`, `MAX_TEAM_SIZE`, etc.) |
| `src/services/pokeapi.js` | All API calls, caching, `groupForms`, `deriveBaseName`, `getLatestMoves` |
| `src/services/typeChart.js` | 18×18 type effectiveness matrix + `TYPE_COLORS` map |
| `src/services/validation.js` | Team validation checks (returns `{ checks, issueCount, ready }`) |
| `src/App.jsx` | Root state: `team`, `savedTeams`, dark mode; save/load/delete handlers |
| `src/components/TeamGrid/` | 6-slot grid + search modal trigger + editor trigger |
| `src/components/PokemonEditor/` | Full editor modal (moves, base stats, ability, nature, item, EVs) |
| `src/components/PokemonSearchModal/` | Search with IntersectionObserver lazy-loading |
| `src/components/SavedTeams/` | My Teams modal with Copy (clipboard) + Export (.txt) in Showdown format |
| `src/components/TeamAnalysis/` | Type defense chart + validation checklist |

## Showdown export format
`toShowdown()` in `SavedTeams.jsx` produces:
```
Gardevoir @ Choice Specs
Ability: Synchronize
Modest Nature
EVs: 10 SpA / 4 Spe
- Moonblast
- Psychic
```
`capWords()` converts hyphenated API names to title case for display.
