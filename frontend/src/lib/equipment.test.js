import { describe, expect, it } from 'vitest'
import {
  ALL_EQUIPMENT,
  ALWAYS_AVAILABLE,
  LOCATION_TYPES,
  defaultLocationIcon,
  activeProfile,
  getProfileById,
  getActiveOrFirstProfile,
  exAvailable,
  countAvailableExercises,
  filterExercisesByEquipment,
  newProfile,
  addProfileToStore,
  updateProfileInStore,
  deleteProfileFromStore,
  setActiveProfileInStore,
  STANDARD_GYM_EQUIPMENT_IDS
} from './equipment.js'

describe('equipment and multi-location module', () => {
  it('defines all 28 equipment types in ALL_EQUIPMENT with body weight always available', () => {
    expect(ALL_EQUIPMENT).toHaveLength(28)
    expect(ALL_EQUIPMENT).toContain('dumbbell')
    expect(ALL_EQUIPMENT).toContain('cable')
    expect(ALL_EQUIPMENT).toContain('smith machine')
    expect(ALWAYS_AVAILABLE).toBe('body weight')
  })

  it('provides rich location types and default icons', () => {
    expect(LOCATION_TYPES).toHaveLength(4)
    expect(defaultLocationIcon('gym')).toBe('🏢')
    expect(defaultLocationIcon('home')).toBe('🏠')
    expect(defaultLocationIcon('outdoor')).toBe('🌳')
    expect(defaultLocationIcon('travel')).toBe('🧳')
    expect(defaultLocationIcon('unknown')).toBe('🏢')
  })

  it('creates valid location profiles with newProfile', () => {
    const p1 = newProfile('باشگاه اکسیژن', 'gym', ['dumbbell', 'barbell'])
    expect(p1.id).toMatch(/^eq/)
    expect(p1.name).toBe('باشگاه اکسیژن')
    expect(p1.type).toBe('gym')
    expect(p1.icon).toBe('🏢')
    expect(p1.equipment).toEqual(['dumbbell', 'barbell'])
    expect(p1._ts).toBeGreaterThan(0)

    const p2 = newProfile('هوم‌جیم من', 'home', ['band'], '🏡')
    expect(p2.name).toBe('هوم‌جیم من')
    expect(p2.type).toBe('home')
    expect(p2.icon).toBe('🏡')
    expect(p2.equipment).toEqual(['band'])
  })

  it('resolves activeProfile correctly', () => {
    const p = newProfile('Gym', 'gym', ['dumbbell'])
    const S1 = { equipProfiles: [p], activeEquipId: p.id, equipFilterOn: true }
    expect(activeProfile(S1)).toBe(p)

    // filter is off -> activeProfile is null
    const S2 = { equipProfiles: [p], activeEquipId: p.id, equipFilterOn: false }
    expect(activeProfile(S2)).toBeNull()

    // activeEquipId not found
    const S3 = { equipProfiles: [p], activeEquipId: 'other', equipFilterOn: true }
    expect(activeProfile(S3)).toBeNull()
  })

  it('evaluates exAvailable accurately with body weight always allowed', () => {
    const gymProfile = newProfile('Gym', 'gym', ['dumbbell', 'cable'])
    const S = { equipProfiles: [gymProfile], activeEquipId: gymProfile.id, equipFilterOn: true }

    // Bodyweight is always available
    expect(exAvailable(S, { eq: 'body weight' })).toBe(true)
    expect(exAvailable(S, { eq: null })).toBe(true)

    // In equipment list
    expect(exAvailable(S, { eq: 'dumbbell' })).toBe(true)
    expect(exAvailable(S, { eq: 'cable' })).toBe(true)

    // Not in equipment list
    expect(exAvailable(S, { eq: 'smith machine' })).toBe(false)
    expect(exAvailable(S, { eq: 'barbell' })).toBe(false)

    // With filter turned off, all exercises are available
    const S_off = { ...S, equipFilterOn: false }
    expect(exAvailable(S_off, { eq: 'smith machine' })).toBe(true)

    // With specific profile id parameter
    const homeProfile = newProfile('Home', 'home', ['band'])
    const S_multi = { ...S, equipProfiles: [gymProfile, homeProfile] }
    expect(exAvailable(S_multi, { eq: 'band' }, homeProfile.id)).toBe(true)
    expect(exAvailable(S_multi, { eq: 'cable' }, homeProfile.id)).toBe(false)
  })

  it('computes countAvailableExercises and percentages accurately', () => {
    const fullGym = newProfile('Standard Gym', 'gym', STANDARD_GYM_EQUIPMENT_IDS)
    const S = { equipProfiles: [fullGym], activeEquipId: fullGym.id, equipFilterOn: true }

    const res = countAvailableExercises(S)
    expect(res.total).toBe(1324)
    expect(res.available).toBeGreaterThan(1000)
    expect(res.percent).toBeGreaterThan(80)

    const home = newProfile('Minimal Home', 'home', [])
    const resHome = countAvailableExercises(S, home)
    // Even with 0 equipment, bodyweight exercises (325) are available
    expect(resHome.available).toBe(325)
    expect(resHome.percent).toBe(25)
  })

  it('filters an array of exercises with filterExercisesByEquipment', () => {
    const p = newProfile('Gym', 'gym', ['dumbbell'])
    const S = { equipProfiles: [p], activeEquipId: p.id, equipFilterOn: true }

    const list = [
      { id: '1', n: 'Push up', eq: 'body weight' },
      { id: '2', n: 'DB curl', eq: 'dumbbell' },
      { id: '3', n: 'BB squat', eq: 'barbell' },
    ]

    const filtered = filterExercisesByEquipment(list, S)
    expect(filtered).toHaveLength(2)
    expect(filtered.map(x => x.id)).toEqual(['1', '2'])
  })

  it('manages store state correctly via helper functions', () => {
    let state = { S: { equipProfiles: [], activeEquipId: null, equipFilterOn: false } }
    const update = fn => { fn(state.S) }

    // 1. Add profile
    const id1 = addProfileToStore(update, { name: 'Gym 1', type: 'gym', equipment: ['dumbbell'] })
    expect(state.S.equipProfiles).toHaveLength(1)
    expect(state.S.activeEquipId).toBe(id1)

    // 2. Add second profile
    const id2 = addProfileToStore(update, { name: 'Home', type: 'home', equipment: ['band'] })
    expect(state.S.equipProfiles).toHaveLength(2)
    expect(state.S.activeEquipId).toBe(id1) // keeps first as active

    // 3. Switch active profile
    setActiveProfileInStore(update, id2)
    expect(state.S.activeEquipId).toBe(id2)
    expect(state.S.equipFilterOn).toBe(true)

    // 4. Update profile
    updateProfileInStore(update, id2, { name: 'Cozy Home', equipment: ['band', 'kettlebell'] })
    const updated = state.S.equipProfiles.find(p => p.id === id2)
    expect(updated.name).toBe('Cozy Home')
    expect(updated.equipment).toEqual(['band', 'kettlebell'])

    // 5. Delete profile
    deleteProfileFromStore(update, id2)
    expect(state.S.equipProfiles).toHaveLength(1)
    expect(state.S.activeEquipId).toBe(id1)
  })
})
