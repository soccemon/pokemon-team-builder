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

// Maximum total stat points (EVs) a Pokémon can have across all six stats.
// This uses the Pokémon Champions system (max 66), not the standard VGC system (max 508).
export const MAX_SP_TOTAL = 66
