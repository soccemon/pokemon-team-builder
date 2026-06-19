// App-wide constants shared across components and services.
// Change values here to affect the whole app — nothing should hardcode these inline.

// Base URL for all PokéAPI REST requests
export const POKEAPI_BASE = 'https://pokeapi.co/api/v2'

// Base URL for Pokémon sprite images hosted on the PokeAPI GitHub CDN
export const SPRITE_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'

// Maximum number of Pokémon allowed on a team
export const MAX_TEAM_SIZE = 6

// Maximum number of moves a single Pokémon can have
export const MAX_MOVES = 4

// Maximum total stat points a Pokémon can have across all six stats (Pokémon Champions system).
export const MAX_SP_TOTAL = 66

// Maximum stat points allowed in any single stat (Pokémon Champions per-stat cap).
export const MAX_SP_PER_STAT = 32
