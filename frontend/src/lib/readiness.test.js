import { describe, expect, it } from 'vitest'
import {
  calcAverageFatigue,
  calcReadinessScore,
  calcSleepScore,
  getSleepForDay,
  readinessStatus,
  recentSleepHistory,
  setSleepForDay,
} from './readiness.js'

describe('Readiness & Sleep Tracking', () => {
  it('reads and normalizes sleep for day', () => {
    const st = {
      sleepLog: {
        '2026-10-08': { duration: 7.5, quality: 4, rhr: 58, energy: 4 }
      }
    }
    const entry = getSleepForDay(st, '2026-10-08')
    expect(entry).toEqual({ duration: 7.5, quality: 4, rhr: 58, energy: 4 })
    expect(getSleepForDay(st, '2026-10-07')).toBeNull()
  })

  it('updates and deletes sleep for day', () => {
    let log = {}
    log = setSleepForDay(log, '2026-10-08', { duration: 8, quality: 5 })
    expect(log['2026-10-08'].duration).toBe(8)
    expect(log['2026-10-08'].quality).toBe(5)

    // Deleting when duration <= 0
    log = setSleepForDay(log, '2026-10-08', { duration: 0 })
    expect(log['2026-10-08']).toBeUndefined()
  })

  it('calculates sleep score accurately', () => {
    // 8h with quality 4 out of target 8h -> ~100
    const score1 = calcSleepScore({ duration: 8, quality: 4 }, 8)
    expect(score1).toBeGreaterThanOrEqual(95)

    // 5h with quality 2 -> lower score
    const score2 = calcSleepScore({ duration: 5, quality: 2 }, 8)
    expect(score2).toBeLessThan(60)

    expect(calcSleepScore(null)).toBeNull()
  })

  it('calculates system fatigue when no workouts exist', () => {
    const avg = calcAverageFatigue([])
    expect(avg).toBe(0)
  })

  it('computes overall readiness score', () => {
    // Great sleep + no fatigue => Prime score (>= 85)
    const primeScore = calcReadinessScore({
      sleepEntry: { duration: 8.5, quality: 5, energy: 5 },
      targetHours: 8,
      workouts: [],
    })
    expect(primeScore).toBeGreaterThanOrEqual(85)
    const status = readinessStatus(primeScore)
    expect(status.state).toBe('prime')

    // Low sleep + high fatigue simulation
    const fatiguedScore = calcReadinessScore({
      sleepEntry: { duration: 4.5, quality: 1, energy: 1 },
      targetHours: 8,
      workouts: [],
    })
    expect(fatiguedScore).toBeLessThan(70)
  })

  it('provides appropriate athletic status and recommendation', () => {
    const s1 = readinessStatus(90)
    expect(s1.label).toBe('Prime')
    expect(s1.tone).toBe('var(--green)')

    const s2 = readinessStatus(70)
    expect(s2.label).toBe('Ready')
    expect(s2.tone).toBe('var(--teal)')

    const s3 = readinessStatus(45)
    expect(s3.label).toBe('Recovering')
    expect(s3.tone).toBe('var(--orange)')
  })

  it('builds recent sleep history for 7 days', () => {
    const today = new Date().toISOString().slice(0, 10)
    const log = {
      [today]: { duration: 8, quality: 4 },
    }
    const history = recentSleepHistory(log, 7, 8)
    expect(history).toHaveLength(7)
    expect(history[history.length - 1].duration).toBe(8)
    expect(history[history.length - 1].met).toBe(true)
  })
})
