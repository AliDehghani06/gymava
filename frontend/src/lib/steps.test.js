import { describe, it, expect } from 'vitest'
import {
  DEFAULT_STEP_TARGET,
  calcStepMetrics,
  getStepsForDay,
  setStepsForDay,
  addSteps,
  stepProgress,
  recentStepHistory,
} from './steps.js'

describe('Daily Steps and Active Activity Tracking', () => {
  it('calculates distance and active calories from steps', () => {
    const { distanceKm, activeKcal } = calcStepMetrics(10000, 75)
    expect(distanceKm).toBe(7.8)
    expect(activeKcal).toBe(400)
  })

  it('normalizes steps for a day', () => {
    const zero = getStepsForDay({}, '2026-10-08')
    expect(zero.steps).toBe(0)
    expect(zero.distanceKm).toBe(0)

    const filled = getStepsForDay({ stepLog: { '2026-10-08': 8500 } }, '2026-10-08')
    expect(filled.steps).toBe(8500)
    expect(filled.distanceKm).toBe(6.63)
    expect(filled.activeKcal).toBe(340)
  })

  it('sets and clears step log for a day', () => {
    let log = setStepsForDay({}, '2026-10-08', 6000)
    expect(log['2026-10-08']).toBe(6000)

    log = setStepsForDay({ stepLog: log }, '2026-10-08', 0)
    expect(log['2026-10-08']).toBeUndefined()
  })

  it('adds and subtracts steps cleanly', () => {
    let log = {}
    log = addSteps(log, 2500, '2026-10-08')
    expect(log['2026-10-08']).toBe(2500)

    log = addSteps(log, 1500, '2026-10-08')
    expect(log['2026-10-08']).toBe(4000)

    log = addSteps(log, -4000, '2026-10-08')
    expect(log['2026-10-08']).toBeUndefined()
  })

  it('computes progress against step target', () => {
    const progress = stepProgress(7500, 10000)
    expect(progress.pct).toBe(75)
    expect(progress.remaining).toBe(2500)
    expect(progress.achieved).toBe(false)

    const achieved = stepProgress(11000, 10000)
    expect(achieved.pct).toBe(110)
    expect(achieved.remaining).toBe(0)
    expect(achieved.achieved).toBe(true)
  })

  it('generates 7-day step history', () => {
    const hist = recentStepHistory({ stepLog: {}, stepTarget: 8000 }, 7)
    expect(hist).toHaveLength(7)
    expect(hist[0].target).toBe(8000)
    expect(hist[0].steps).toBe(0)
  })

  it('handles sensor sync gracefully when off-mobile or sensor not active', async () => {
    const { syncSensorSteps } = await import('./steps.js')
    let state = { stepLog: {} }
    const updateStore = fn => fn(state)
    const result = await syncSensorSteps(updateStore)
    expect(result).toBeNull()
    expect(state.stepLog).toEqual({})
  })
})
