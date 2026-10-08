import { describe, expect, it } from 'vitest'
import {
  EQUIPMENT_CATALOG,
  EQUIPMENT_BY_ID,
  EQUIPMENT_CATEGORIES,
  STANDARD_GYM_EQUIPMENT_IDS,
  HOME_GYM_EQUIPMENT_IDS,
  equipmentImgUrl,
  equipmentGifUrl,
  getEquipmentByCategory,
  equipmentLabel
} from './equipment-catalog.js'
import { EXDB } from './exercises-data.js'

describe('equipment-catalog module', () => {
  it('covers all 28 distinct equipment types present in EXDB', () => {
    const exdbEqs = new Set(EXDB.map(e => e.eq).filter(Boolean))
    expect(exdbEqs.size).toBe(28)
    expect(EQUIPMENT_CATALOG).toHaveLength(28)

    for (const eq of exdbEqs) {
      expect(EQUIPMENT_BY_ID[eq], `Missing equipment in catalog: ${eq}`).toBeDefined()
    }
  })

  it('has valid categories, icons, and non-empty sample visual data for each item', () => {
    const validCategories = new Set(EQUIPMENT_CATEGORIES.map(c => c.id).filter(id => id !== 'all'))

    for (const item of EQUIPMENT_CATALOG) {
      expect(validCategories.has(item.category), `Invalid category for ${item.id}`).toBe(true)
      expect(item.nameFa.trim()).not.toBe('')
      expect(item.nameEn.trim()).not.toBe('')
      expect(item.sampleImg).toMatch(/\.jpg$/)
      expect(item.sampleGif).toMatch(/\.gif$/)
      expect(item.count).toBeGreaterThan(0)

      const imgUrl = equipmentImgUrl(item.id)
      const gifUrl = equipmentGifUrl(item.id)
      expect(imgUrl).toContain(item.sampleImg)
      expect(gifUrl).toContain(item.sampleGif)
    }
  })

  it('filters equipment accurately by category', () => {
    const machines = getEquipmentByCategory('machines')
    expect(machines.length).toBeGreaterThan(0)
    expect(machines.every(e => e.category === 'machines')).toBe(true)

    const all = getEquipmentByCategory('all')
    expect(all).toHaveLength(28)
  })

  it('provides sensible standard gym and home gym presets', () => {
    expect(STANDARD_GYM_EQUIPMENT_IDS).toContain('dumbbell')
    expect(STANDARD_GYM_EQUIPMENT_IDS).toContain('barbell')
    expect(STANDARD_GYM_EQUIPMENT_IDS).toContain('cable')
    expect(STANDARD_GYM_EQUIPMENT_IDS).toContain('smith machine')

    expect(HOME_GYM_EQUIPMENT_IDS).toContain('dumbbell')
    expect(HOME_GYM_EQUIPMENT_IDS).toContain('band')
    expect(HOME_GYM_EQUIPMENT_IDS).not.toContain('smith machine')
  })

  it('resolves localized labels properly', () => {
    expect(equipmentLabel('cable', 'fa')).toContain('سیم‌کش')
    expect(equipmentLabel('cable', 'en')).toBe('Cable Machine')
  })
})
