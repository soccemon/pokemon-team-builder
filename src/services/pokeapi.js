import { POKEAPI_BASE } from '../config'

const CACHE_PREFIX = 'teamdex_cache_'

function cacheGet(key) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

function cacheSet(key, value) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(value))
  } catch {}
}

async function fetchWithCache(url) {
  const cached = cacheGet(url)
  if (cached !== null) return cached

  const res = await fetch(url)
  if (!res.ok) throw new Error(`PokéAPI error: ${res.status} ${url}`)
  const data = await res.json()
  cacheSet(url, data)
  return data
}

// Version groups ordered newest → oldest. Used to pick the best learnset.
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

// Extracts the numeric ID from a PokéAPI resource URL
function urlId(url) {
  return parseInt(url.split('/').filter(Boolean).pop(), 10)
}

// Groups alternate forms (ID >= 10001) directly after their base form.
// Uses longest-prefix matching so multi-hyphen base names like mr-mime work.
function groupForms(list) {
  const base = list.filter(p => urlId(p.url) < 10000)
  const alts = list.filter(p => urlId(p.url) >= 10000)

  const baseNameSet = new Set(base.map(p => p.name))

  function findBase(name) {
    const parts = name.split('-')
    // Try prefixes longest → shortest (skip the full name itself)
    for (let i = parts.length - 1; i >= 1; i--) {
      const candidate = parts.slice(0, i).join('-')
      if (baseNameSet.has(candidate)) return candidate
    }
    return null
  }

  const formsByBase = {}
  const unmatched = []
  for (const alt of alts) {
    const baseName = findBase(alt.name)
    if (baseName) {
      ;(formsByBase[baseName] ??= []).push(alt)
    } else {
      unmatched.push(alt)
    }
  }

  const result = []
  for (const b of base) {
    result.push(b)
    if (formsByBase[b.name]) result.push(...formsByBase[b.name])
  }
  result.push(...unmatched)
  return result
}

// Returns ALL Pokemon from the API grouped so alternate forms follow their base.
// Cache key versioned so a stale flat list is replaced automatically.
export async function fetchAllPokemonList() {
  const cacheKey = 'all_pokemon_list_v2'
  const cached = cacheGet(cacheKey)
  if (cached) return cached

  const head = await fetchWithCache(`${POKEAPI_BASE}/pokemon?limit=1`)
  const all = await fetchWithCache(`${POKEAPI_BASE}/pokemon?limit=${head.count}`)
  const list = all.results.map(p => ({ name: p.name, url: p.url }))

  const grouped = groupForms(list)
  cacheSet(cacheKey, grouped)
  return grouped
}

// Fetches full pokemon data (types, sprites, stats, moves)
export async function fetchPokemon(nameOrId) {
  return fetchWithCache(`${POKEAPI_BASE}/pokemon/${nameOrId}`)
}

// Fetches pokemon species data
export async function fetchPokemonSpecies(nameOrId) {
  return fetchWithCache(`${POKEAPI_BASE}/pokemon-species/${nameOrId}`)
}

// Given an alternate form name (e.g. "charizard-mega-x"), returns the base
// form name ("charizard") using the cached pokemon list — no extra API calls.
// Returns null if the name is already a base form or the list isn't cached yet.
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

// Returns move names from the most recent generation this Pokemon appears in.
// Falls back to all moves if no known version group is found.
export function getLatestMoves(pokemonData) {
  const vgSet = new Set()
  for (const entry of pokemonData.moves) {
    for (const d of entry.version_group_details) {
      vgSet.add(d.version_group.name)
    }
  }

  // Find the highest-priority version group this Pokemon has moves in
  const bestVG = VERSION_GROUP_PRIORITY.find(vg => vgSet.has(vg))

  if (!bestVG) {
    // Fallback: return all moves alphabetically
    return pokemonData.moves.map(e => e.move.name).sort()
  }

  const moves = []
  for (const entry of pokemonData.moves) {
    const inVG = entry.version_group_details.some(d => d.version_group.name === bestVG)
    if (inVG) moves.push(entry.move.name)
  }
  return moves.sort()
}

// Fetches move detail (type, power, damage_class, pp)
export async function fetchMove(nameOrId) {
  return fetchWithCache(`${POKEAPI_BASE}/move/${nameOrId}`)
}

// Fetches all natures
export async function fetchNatures() {
  const cacheKey = 'all_natures'
  const cached = cacheGet(cacheKey)
  if (cached) return cached

  const index = await fetchWithCache(`${POKEAPI_BASE}/nature?limit=25`)
  const natures = await Promise.all(
    index.results.map(n => fetchWithCache(n.url))
  )
  cacheSet(cacheKey, natures)
  return natures
}

// Fetches item detail
export async function fetchItem(nameOrId) {
  return fetchWithCache(`${POKEAPI_BASE}/item/${nameOrId}`)
}

// Fetches all items (cached as a flat list)
export async function fetchAllItems() {
  const cacheKey = 'all_items'
  const cached = cacheGet(cacheKey)
  if (cached) return cached

  const first = await fetchWithCache(`${POKEAPI_BASE}/item?limit=1`)
  const all = await fetchWithCache(`${POKEAPI_BASE}/item?limit=${first.count}`)
  const items = all.results.map(i => ({ name: i.name, url: i.url }))
  cacheSet(cacheKey, items)
  return items
}
