import { t } from './i18n.js'
import { EXDB } from './exercises-data.js'
import {
  EQUIPMENT_CATALOG,
  EQUIPMENT_BY_ID,
  STANDARD_GYM_EQUIPMENT_IDS,
  HOME_GYM_EQUIPMENT_IDS,
} from './equipment-catalog.js'

// Every equipment value present in the catalogue, most common first — this becomes the
// checklist Settings shows when you build a profile.
export const ALL_EQUIPMENT = (() => {
  const c = {}
  EXDB.forEach(e => { if (e.eq) c[e.eq] = (c[e.eq] || 0) + 1 })
  return Object.keys(c).sort((a, b) => c[b] - c[a] || (a < b ? -1 : 1))
})()

// Body weight is never gated by a profile — no gym or home setup can take it away from you,
// and every profile should be able to see bodyweight exercises regardless of what's checked.
export const ALWAYS_AVAILABLE = 'body weight'

/**
 * Standard workout location types with their descriptive labels and icons.
 */
export const LOCATION_TYPES = [
  { id: 'gym', labelFa: 'باشگاه بدنسازی', labelEn: 'Gym / Fitness Center', icon: '🏢' },
  { id: 'home', labelFa: 'خانه / هوم‌جیم', labelEn: 'Home Gym', icon: '🏠' },
  { id: 'outdoor', labelFa: 'فضای باز / پارک', labelEn: 'Outdoor / Park', icon: '🌳' },
  { id: 'travel', labelFa: 'سفر / هتل', labelEn: 'Travel / Hotel', icon: '🧳' },
]

/**
 * Default icon for a location type.
 */
export function defaultLocationIcon(type = 'gym') {
  const match = LOCATION_TYPES.find(t => t.id === type)
  return match ? match.icon : '🏢'
}

/**
 * Resolves the currently active location profile from store state S.
 * If filtering is off or no active profile matches, returns null.
 */
export function activeProfile(S) {
  if (!S?.equipFilterOn) return null
  const profiles = S?.equipProfiles || []
  return profiles.find(p => p.id === S?.activeEquipId) || null
}

/**
 * Retrieves a location profile by its id regardless of whether filter is active.
 */
export function getProfileById(S, id) {
  if (!id) return null
  const profiles = S?.equipProfiles || []
  return profiles.find(p => p.id === id) || null
}

/**
 * Returns either the active profile, or the first configured profile, or null.
 */
export function getActiveOrFirstProfile(S) {
  const profiles = S?.equipProfiles || []
  if (!profiles.length) return null
  if (S?.activeEquipId) {
    const found = profiles.find(p => p.id === S.activeEquipId)
    if (found) return found
  }
  return profiles[0]
}

/**
 * Whether an exercise is usable under a location profile.
 * If specificProfileId is supplied, evaluates against that profile.
 * Otherwise evaluates against activeProfile(S).
 * When no active profile or filtering is off, returns true (all exercises available).
 */
export function exAvailable(S, ex, specificProfileId = null) {
  if (!ex) return true
  const p = specificProfileId ? getProfileById(S, specificProfileId) : activeProfile(S)
  if (!p) return true
  if (!ex.eq || ex.eq === ALWAYS_AVAILABLE) return true
  return (p.equipment || []).includes(ex.eq)
}

/**
 * Counts total available exercises for a given profile or active profile.
 * Returns { available, total, percent }
 */
export function countAvailableExercises(S, profileOrId = null) {
  const p = typeof profileOrId === 'string'
    ? getProfileById(S, profileOrId)
    : (profileOrId || activeProfile(S))

  const total = EXDB.length
  if (!p) {
    return { available: total, total, percent: 100 }
  }

  const equipSet = new Set(p.equipment || [])
  let available = 0
  for (const ex of EXDB) {
    if (!ex.eq || ex.eq === ALWAYS_AVAILABLE || equipSet.has(ex.eq)) {
      available++
    }
  }

  const percent = total > 0 ? Math.round((available / total) * 100) : 0
  return { available, total, percent }
}

/**
 * Filters a list of exercises by a location profile's equipment.
 */
export function filterExercisesByEquipment(exercises, S, specificProfileId = null) {
  if (!Array.isArray(exercises)) return []
  return exercises.filter(ex => exAvailable(S, ex, specificProfileId))
}

/**
 * Factory for creating a new workout location profile.
 */
export function newProfile(name, type = 'gym', equipment = [], icon = null) {
  return {
    id: 'eq' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: (name || '').trim(),
    type: type || 'gym',
    icon: icon || defaultLocationIcon(type),
    equipment: Array.isArray(equipment) ? [...equipment] : [],
    _ts: Date.now()
  }
}

/**
 * Store action helpers: create and persist a new profile.
 */
export function addProfileToStore(update, { name, type = 'gym', equipment = [], icon = null }) {
  let createdId = null
  update(s => {
    s.equipProfiles = s.equipProfiles || []
    const p = newProfile(name, type, equipment, icon)
    s.equipProfiles.push(p)
    createdId = p.id
    if (!s.activeEquipId) s.activeEquipId = p.id
  })
  return createdId
}

/**
 * Store action helper: update an existing profile.
 */
export function updateProfileInStore(update, id, patch) {
  update(s => {
    s.equipProfiles = s.equipProfiles || []
    const p = s.equipProfiles.find(x => x.id === id)
    if (p) {
      if (patch.name !== undefined) p.name = patch.name.trim()
      if (patch.type !== undefined) p.type = patch.type
      if (patch.icon !== undefined) p.icon = patch.icon
      if (patch.equipment !== undefined) p.equipment = [...patch.equipment]
      p._ts = Date.now()
    }
  })
}

/**
 * Store action helper: delete a profile and clean up active ID.
 */
export function deleteProfileFromStore(update, id) {
  update(s => {
    s.equipProfiles = (s.equipProfiles || []).filter(x => x.id !== id)
    if (s.activeEquipId === id) {
      s.activeEquipId = (s.equipProfiles[0] && s.equipProfiles[0].id) || null
    }
    if (!s.equipProfiles.length) {
      s.equipFilterOn = false
    }
  })
}

/**
 * Store action helper: switch active profile.
 */
export function setActiveProfileInStore(update, id) {
  update(s => {
    s.activeEquipId = id
    s.equipFilterOn = !!id
  })
}

// Re-export constants for easy access
export {
  EQUIPMENT_CATALOG,
  EQUIPMENT_BY_ID,
  STANDARD_GYM_EQUIPMENT_IDS,
  HOME_GYM_EQUIPMENT_IDS
}
