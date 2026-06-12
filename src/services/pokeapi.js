// All PokéAPI data fetching and localStorage caching lives here.
// Every API response is cached indefinitely so the app works fast after the first load.
// Cache keys are prefixed with CACHE_PREFIX to avoid colliding with other localStorage data.

import { POKEAPI_BASE } from '../config'

const CACHE_PREFIX = 'teamdex_cache_'

/** Reads a cached value by key. Returns null on miss or parse error. */
function cacheGet(key) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

/** Writes a value to the cache. Silently swallows QuotaExceededError. */
function cacheSet(key, value) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(value))
  } catch {}
}

/**
 * Removes per-URL API cache entries (individual Pokémon, move, and list responses).
 * These are the largest cache entries and are safe to evict — they'll re-fetch from
 * the network on next use. Called by App when a saved-teams write fails due to quota.
 */
export function evictApiCache() {
  const urlPrefix = `${CACHE_PREFIX}https://`
  try {
    Object.keys(localStorage)
      .filter(k => k.startsWith(urlPrefix))
      .forEach(k => localStorage.removeItem(k))
  } catch {}
}

/**
 * Fetches a URL, returning the cached response if one exists.
 * On a cache miss, fetches from the network, stores the result, then returns it.
 * Throws if the HTTP response is not OK.
 */
async function fetchWithCache(url) {
  const cached = cacheGet(url)
  if (cached !== null) return cached

  const res = await fetch(url)
  if (!res.ok) throw new Error(`PokéAPI error: ${res.status} ${url}`)
  const data = await res.json()
  cacheSet(url, data)
  return data
}

// Version groups ordered newest → oldest.
// getLatestMoves() walks this list and picks the first group the Pokémon has moves in,
// so the returned learnset always reflects the most recent game that Pokémon appeared in.
const VERSION_GROUP_PRIORITY = [
  'scarlet-violet',
  'brilliant-diamond-and-shining-pearl',
  'sword-shield',
  'lets-go-pikachu-lets-go-eevee',
  'ultra-sun-ultra-moon',
  'sun-moon',
  'omega-ruby-alpha-sapphire',
  'x-y',
  'black-2-white-2',
  'black-white',
  'heartgold-soulsilver',
  'platinum',
  'diamond-pearl',
  'firered-leafgreen',
  'emerald',
  'ruby-sapphire',
  'colosseum',
  'xd',
  'crystal',
  'gold-silver',
  'red-blue',
  'yellow',
]

/** Extracts the numeric Pokémon ID from a PokéAPI resource URL. */
function urlId(url) {
  return parseInt(url.split('/').filter(Boolean).pop(), 10)
}

/**
 * Reorders the flat Pokémon list so every alternate form (mega, regional, Gigantamax)
 * appears directly after its base form rather than at the end of the list.
 *
 * PokéAPI gives base forms IDs < 10000 and alternate forms IDs >= 10000.
 * Matching uses longest-prefix: "charizard-mega-x" → tries "charizard-mega" (not a base),
 * then "charizard" (is a base) → inserts after charizard.
 * This correctly handles multi-hyphen base names like "mr-mime".
 */
function groupForms(list) {
  const base = list.filter(p => urlId(p.url) < 10000)
  const alts = list.filter(p => urlId(p.url) >= 10000)

  const baseNameSet = new Set(base.map(p => p.name))

  // Returns the base-form name for an alternate form name, or null if no match.
  function findBase(name) {
    const parts = name.split('-')
    for (let i = parts.length - 1; i >= 1; i--) {
      const candidate = parts.slice(0, i).join('-')
      if (baseNameSet.has(candidate)) return candidate
    }
    return null
  }

  // Group alternates by their base name
  const formsByBase = {}
  const unmatched = []
  for (const alt of alts) {
    const baseName = findBase(alt.name)
    if (baseName) {
      ;(formsByBase[baseName] ??= []).push(alt)
    } else {
      unmatched.push(alt) // couldn't find a base — append at the end
    }
  }

  // Build the result: each base followed immediately by its alternate forms
  const result = []
  for (const b of base) {
    result.push(b)
    if (formsByBase[b.name]) result.push(...formsByBase[b.name])
  }
  result.push(...unmatched)
  return result
}

/**
 * Returns the full list of all Pokémon (base + alternate forms), grouped so alternates
 * appear after their base. Cached under 'all_pokemon_list_v2'.
 *
 * The "v2" suffix in the cache key ensures stale flat lists from older sessions
 * are replaced with the grouped version automatically.
 */
export async function fetchAllPokemonList() {
  const cacheKey = 'all_pokemon_list_v2'
  const cached = cacheGet(cacheKey)
  if (cached) return cached

  // First request gets the total count so we can fetch everything in one shot
  const head = await fetchWithCache(`${POKEAPI_BASE}/pokemon?limit=1`)
  const all  = await fetchWithCache(`${POKEAPI_BASE}/pokemon?limit=${head.count}`)
  const list = all.results.map(p => ({ name: p.name, url: p.url }))

  const grouped = groupForms(list)
  cacheSet(cacheKey, grouped)
  return grouped
}

/** Fetches a Pokémon's full data (types, sprites, stats, moves, abilities) by name or ID. */
export async function fetchPokemon(nameOrId) {
  return fetchWithCache(`${POKEAPI_BASE}/pokemon/${nameOrId}`)
}

/** Fetches species-level data (evolution chain, flavor text, etc.) by name or ID. */
export async function fetchPokemonSpecies(nameOrId) {
  return fetchWithCache(`${POKEAPI_BASE}/pokemon-species/${nameOrId}`)
}

/**
 * Given an alternate form name (e.g. "charizard-mega-x"), returns the base form name
 * ("charizard") by reading the already-cached Pokémon list — no extra API calls needed.
 *
 * Returns null if:
 *  - The list isn't in localStorage yet (rare: user opened an editor before the search modal loaded)
 *  - The name is already a base form
 *
 * Used by PokemonEditor to fall back to the base form's learnset when a mega has no moves.
 */
export function deriveBaseName(name) {
  const list = cacheGet('all_pokemon_list_v2')
  if (!list) return null

  const baseNames = new Set(
    list.filter(p => urlId(p.url) < 10000).map(p => p.name)
  )

  const parts = name.split('-')
  for (let i = parts.length - 1; i >= 1; i--) {
    const candidate = parts.slice(0, i).join('-')
    if (baseNames.has(candidate)) return candidate
  }
  return null
}

/**
 * Returns the move names a Pokémon can learn, filtered to the most recent game it appears in.
 * Walks VERSION_GROUP_PRIORITY newest-first; uses the first version group that exists in the
 * Pokémon's move data.
 *
 * Falls back to all moves alphabetically if none of the known version groups match
 * (e.g. a very old game-exclusive Pokémon).
 *
 * Megas and most alternate forms have pokemonData.moves = [] in PokéAPI — callers should
 * detect the empty return and fall back to the base form (see PokemonEditor).
 */
export function getLatestMoves(pokemonData) {
  // Collect every version group this Pokémon has move entries for
  const vgSet = new Set()
  for (const entry of pokemonData.moves) {
    for (const d of entry.version_group_details) {
      vgSet.add(d.version_group.name)
    }
  }

  const bestVG = VERSION_GROUP_PRIORITY.find(vg => vgSet.has(vg))

  if (!bestVG) {
    // No known version group found — return everything alphabetically
    return pokemonData.moves.map(e => e.move.name).sort()
  }

  // Return only the moves learnable in that version group
  const moves = []
  for (const entry of pokemonData.moves) {
    const inVG = entry.version_group_details.some(d => d.version_group.name === bestVG)
    if (inVG) moves.push(entry.move.name)
  }
  return moves.sort()
}

/** Fetches a single move's detail (type, power, damage class, PP, flavor text). */
export async function fetchMove(nameOrId) {
  return fetchWithCache(`${POKEAPI_BASE}/move/${nameOrId}`)
}

/**
 * Fetches all 25 natures, caching the full list as a single entry.
 * Each nature object includes increased_stat and decreased_stat for display.
 */
export async function fetchNatures() {
  const cacheKey = 'all_natures'
  const cached = cacheGet(cacheKey)
  if (cached) return cached

  const index   = await fetchWithCache(`${POKEAPI_BASE}/nature?limit=25`)
  const natures = await Promise.all(index.results.map(n => fetchWithCache(n.url)))
  cacheSet(cacheKey, natures)
  return natures
}

/** Fetches a single item's full data (name, sprite, flavor text). */
export async function fetchItem(nameOrId) {
  return fetchWithCache(`${POKEAPI_BASE}/item/${nameOrId}`)
}

/**
 * Fetches every item in PokéAPI as a flat list of { name, url } objects.
 * Cached as a single entry so the item search dropdown loads instantly after first visit.
 */
export async function fetchAllItems() {
  const cacheKey = 'all_items'
  const cached = cacheGet(cacheKey)
  if (cached) return cached

  const first = await fetchWithCache(`${POKEAPI_BASE}/item?limit=1`)
  const all   = await fetchWithCache(`${POKEAPI_BASE}/item?limit=${first.count}`)
  const items = all.results.map(i => ({ name: i.name, url: i.url }))
  cacheSet(cacheKey, items)
  return items
}
