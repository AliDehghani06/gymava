import { describe, expect, it } from 'vitest'
import {
  calcLeanMass,
  calcNavyBodyFat,
  circUnitOf,
  fromCirc,
  getMetricChartPoints,
  latestMeasurement,
  removeMeasurement,
  toCirc,
  upsertMeasurement,
} from './measurements.js'

describe('Measurements & Body Composition', () => {
  it('converts circumference units correctly', () => {
    // 25.4 cm = 10 inches
    expect(toCirc(25.4, 'in')).toBe(10)
    expect(fromCirc(10, 'in')).toBe(25.4)
    // cm mode returns identity
    expect(toCirc(80, 'cm')).toBe(80)
    expect(fromCirc(80, 'cm')).toBe(80)
  })

  it('determines circumference unit based on profile', () => {
    expect(circUnitOf({ circUnit: 'in' })).toBe('in')
    expect(circUnitOf({ circUnit: 'cm' })).toBe('cm')
    expect(circUnitOf({ unit: 'lb' })).toBe('in')
    expect(circUnitOf({ unit: 'kg' })).toBe('cm')
    expect(circUnitOf({})).toBe('cm')
  })

  it('calculates US Navy Body Fat for males', () => {
    // Example: height 180cm, waist 85cm, neck 38cm
    const bf = calcNavyBodyFat({ gender: 'male', height: 180, waist: 85, neck: 38 })
    expect(bf).toBeGreaterThan(10)
    expect(bf).toBeLessThan(20)
    // Invalid inputs return null
    expect(calcNavyBodyFat({ gender: 'male', height: 0, waist: 85, neck: 38 })).toBeNull()
    expect(calcNavyBodyFat({ gender: 'male', height: 180, waist: 35, neck: 38 })).toBeNull()
  })

  it('calculates US Navy Body Fat for females', () => {
    // Example: height 165cm, waist 70cm, neck 32cm, hips 95cm
    const bf = calcNavyBodyFat({ gender: 'female', height: 165, waist: 70, neck: 32, hips: 95 })
    expect(bf).toBeGreaterThan(15)
    expect(bf).toBeLessThan(30)
    // Missing hips returns null
    expect(calcNavyBodyFat({ gender: 'female', height: 165, waist: 70, neck: 32 })).toBeNull()
  })

  it('calculates lean mass and fat mass accurately', () => {
    // 80kg at 15% body fat => 12kg fat, 68kg lean mass
    const res = calcLeanMass(80, 15)
    expect(res).toEqual({ lean: 68, fat: 12 })

    expect(calcLeanMass(0, 15)).toBeNull()
    expect(calcLeanMass(80, -5)).toBeNull()
  })

  it('upserts and sorts measurements by date', () => {
    let list = []
    list = upsertMeasurement(list, '2026-10-02', { waist: 84, fat: 15.2 })
    list = upsertMeasurement(list, '2026-10-01', { waist: 85, fat: 15.5 })
    list = upsertMeasurement(list, '2026-10-02', { waist: 83.5 })

    expect(list).toHaveLength(2)
    expect(list[0].d).toBe('2026-10-01')
    expect(list[1].d).toBe('2026-10-02')
    expect(list[1].waist).toBe(83.5)
    expect(list[1].fat).toBe(15.2) // preserves untouched fields on merge
  })

  it('retrieves latest measurement', () => {
    const st = {
      measurements: [
        { d: '2026-10-01', waist: 85 },
        { d: '2026-10-05', waist: 83, arms: 38.5 },
      ]
    }
    const latest = latestMeasurement(st)
    expect(latest.d).toBe('2026-10-05')
    expect(latest.arms).toBe(38.5)
  })

  it('removes measurements by date', () => {
    const list = [
      { d: '2026-10-01', waist: 85 },
      { d: '2026-10-02', waist: 84 },
    ]
    const updated = removeMeasurement(list, '2026-10-01')
    expect(updated).toHaveLength(1)
    expect(updated[0].d).toBe('2026-10-02')
  })

  it('builds chart points for a specific metric', () => {
    const st = {
      measurements: [
        { d: '2026-10-01', waist: 80, fat: 16 },
        { d: '2026-10-03', fat: 15.5 }, // no waist
        { d: '2026-10-05', waist: 79, fat: 15 },
      ]
    }
    const waistPoints = getMetricChartPoints(st, 'waist', 'cm')
    expect(waistPoints).toHaveLength(2)
    expect(waistPoints[0].y).toBe(80)
    expect(waistPoints[1].y).toBe(79)

    const fatPoints = getMetricChartPoints(st, 'fat', 'cm')
    expect(fatPoints).toHaveLength(3)
    expect(fatPoints[2].y).toBe(15)
  })
})
