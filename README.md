# TeamDex

A competitive Pokémon team builder built for **Pokémon Champions**. Search any Pokémon (including megas and regional forms), customize moves, ability, nature, held item, and stat points, then analyze your team's type coverage at a glance.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react) ![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite) ![PokéAPI](https://img.shields.io/badge/Data-PokéAPI-EF5350)

---

## Features

- **Full Pokédex** — All Pokémon including megas, regional variants, and Gigantamax forms. Alternate forms appear directly after their base in the list.
- **Pokémon Editor** — Per-slot editor with:
  - Move selector (searchable dropdown, filtered to each Pokémon's actual learnset)
  - Ability selector (all abilities including hidden, marked HA)
  - Nature selector
  - Held item search
  - Stat Points spread (max 66 total, matching Pokémon Champions)
  - Base stat bars with color-coded values and BST total
- **Type Coverage Chart** — Table showing every attacking type vs each team member, color-coded by effectiveness. A tally column on the right highlights overlapping weaknesses and resistances.
- **Team Validation** — Live checklist (no duplicates, no duplicate items, valid stat points, full team of 6).
- **Save & Load Teams** — Name and save multiple teams. Load any saved team back onto the builder.
- **Export** — Copy team to clipboard or download as `.txt` in Pokémon Showdown format.
- **Dark mode** — Toggle in the navbar, persisted across sessions.

---

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The app caches all PokéAPI responses in localStorage so subsequent loads are instant.

```bash
npm run build    # production build
npm run preview  # preview production build
```

---

## How It Works

### Data
All data comes from [PokéAPI](https://pokeapi.co). Responses are cached in `localStorage` indefinitely under `teamdex_cache_*` keys. No backend required.

### Stat Points
TeamDex uses a **Stat Points** system (max 66 total) instead of the standard EV system (508 max / 252 per stat) to match Pokémon Champions.

### Alternate Forms & Megas
Megas and other alternate forms have IDs ≥ 10000 in PokéAPI. Because they typically have no learnset of their own, TeamDex automatically falls back to the base form's moveset (e.g. Charizard-Mega-X inherits Charizard's moves).

### Type Coverage Chart
Each row is an attacking type. Each column is a Pokémon on your team. Cells are color-coded:

| Color | Meaning |
|---|---|
| Dark red | 4× (quad weak) |
| Red | 2× (weak) |
| *(empty)* | 1× (neutral) |
| Green | ½× (resist) |
| Dark green | ¼× (strong resist) |
| Purple | 0× (immune) |

The **W / R** tally column counts weaknesses and resistances per type, making team vulnerabilities immediately visible.

### Export Format
The Copy and Export buttons produce Pokémon Showdown–compatible text:

```
Gardevoir @ Choice Specs
Ability: Synchronize
Modest Nature
EVs: 10 SpA / 4 Spe
- Moonblast
- Psychic
- Focus Blast
- Trick
```

---

## Project Structure

```
src/
├── config.js                         # App constants (MAX_SP_TOTAL, etc.)
├── services/
│   ├── pokeapi.js                    # API calls, caching, form grouping, learnset logic
│   ├── typeChart.js                  # Type effectiveness matrix + defense calculations
│   └── validation.js                 # Team validation checks
├── components/
│   ├── Navbar/                       # Top bar: save, load, dark mode
│   ├── TeamGrid/                     # 6-slot grid + search + editor orchestration
│   ├── PokemonSlot/                  # Individual filled/empty slot card
│   ├── PokemonSearchModal/           # Search with lazy-loaded result cards
│   ├── PokemonEditor/                # Full editor modal
│   │   ├── MoveSelector/             # Searchable move dropdown (portalled)
│   │   ├── AbilitySelector/          # Ability button group
│   │   ├── BaseStats/                # Stat bar display
│   │   ├── NatureSelector/           # Nature dropdown
│   │   ├── ItemSelector/             # Item search dropdown
│   │   └── EVSpread/                 # Stat point inputs
│   ├── TeamAnalysis/
│   │   ├── TypeDefenseChart/         # Type coverage table
│   │   └── ValidationChecklist/      # Live team validation
│   └── SavedTeams/                   # Saved teams modal with copy/export
└── styles/
    └── globals.css                   # CSS variables, dark mode, global utilities
```

---

## Tech Stack

- **React 18** + **Vite 5**
- **CSS Modules** only — no Tailwind, no UI libraries
- **PokéAPI** — sole data source
- No backend, no build-time data fetching
