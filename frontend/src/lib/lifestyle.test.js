import { describe, expect, it } from 'vitest'
import {
  DEFAULT_WATER_TARGET,
  DEFAULT_WATER_STEP,
  DEFAULT_HABITS,
  getWaterForDay,
  addWater,
  setWater,
  getWaterTarget,
  getWaterQuickStep,
  waterProgress,
  recentWaterHistory,
  getHabitsList,
  getCompletedHabitsForDay,
  isHabitDone,
  toggleHabitDay,
  habitsProgress,
  habitStreak,
} from './lifestyle.js'

describe('Hydration helpers', () => {
  it('reads water for day with safe defaults', () => {
    expect(getWaterForDay(null, '2026-10-08')).toBe(0)
    expect(getWaterForDay({}, '2026-10-08')).toBe(0)
    expect(getWaterForDay({ waterLog: { '2026-10-08': 750 } }, '2026-10-08')).toBe(750)
    expect(getWaterForDay({ waterLog: { '2026-10-08': -50 } }, '2026-10-08')).toBe(0)
  })

  it('adds and subtracts water safely', () => {
    let log = addWater({}, 250, '2026-10-08')
    expect(log['2026-10-08']).toBe(250)

    log = addWater(log, 500, '2026-10-08')
    expect(log['2026-10-08']).toBe(750)

    log = addWater(log, -250, '2026-10-08')
    expect(log['2026-10-08']).toBe(500)

    log = addWater(log, -1000, '2026-10-08')
    expect(log['2026-10-08']).toBe(0)
  })

  it('sets explicit water amount', () => {
    const log = setWater({}, 1800, '2026-10-08')
    expect(log['2026-10-08']).toBe(1800)
  })

  it('calculates water progress correctly', () => {
    const p1 = waterProgress(1250, 2500)
    expect(p1.pct).toBe(50)
    expect(p1.remaining).toBe(1250)
    expect(p1.met).toBe(false)

    const p2 = waterProgress(3000, 2500)
    expect(p2.pct).toBe(100)
    expect(p2.remaining).toBe(0)
    expect(p2.met).toBe(true)
  })

  it('builds recent water history', () => {
    const log = { '2026-10-08': 2500, '2026-10-07': 2000 }
    const history = recentWaterHistory(log, 2500, 3, new Date('2026-10-08T12:00:00Z'))
    expect(history).toHaveLength(3)
    expect(history[0].iso).toBe('2026-10-08')
    expect(history[0].ml).toBe(2500)
    expect(history[0].met).toBe(true)
    expect(history[1].iso).toBe('2026-10-07')
    expect(history[1].ml).toBe(2000)
    expect(history[1].met).toBe(false)
  })
})

describe('Athletic habits & supplements helpers', () => {
  it('returns default habits when none customized', () => {
    expect(getHabitsList({})).toEqual(DEFAULT_HABITS)
    const custom = [{ id: 'zinc', name: 'Zinc' }]
    expect(getHabitsList({ habits: custom })).toEqual(custom)
  })

  it('toggles habit completion for a day', () => {
    let log = toggleHabitDay({}, 'creatine', '2026-10-08')
    expect(log['2026-10-08']).toContain('creatine')
    expect(isHabitDone({ habitsLog: log }, 'creatine', '2026-10-08')).toBe(true)

    log = toggleHabitDay(log, 'creatine', '2026-10-08')
    expect(log['2026-10-08']).not.toContain('creatine')
    expect(isHabitDone({ habitsLog: log }, 'creatine', '2026-10-08')).toBe(false)
  })

  it('computes habits progress', () => {
    const S = {
      habits: [
        { id: 'h1', name: 'H1' },
        { id: 'h2', name: 'H2' },
      ],
      habitsLog: {
        '2026-10-08': ['h1'],
      },
    }
    const p = habitsProgress(S, '2026-10-08')
    expect(p.total).toBe(2)
    expect(p.done).toBe(1)
    expect(p.pct).toBe(50)
    expect(p.allDone).toBe(false)
  })

  it('computes habit streak across consecutive days', () => {
    const habitsLog = {
      '2026-10-08': ['creatine'],
      '2026-10-07': ['creatine'],
      '2026-10-06': ['creatine'],
      '2026-10-04': ['creatine'], // gap on 10-05
    }
    const ref = new Date('2026-10-08T12:00:00Z')
    expect(habitStreak(habitsLog, 'creatine', ref)).toBe(3)
  })
})
