import { describe, it, expect, vi } from 'vitest'

let mockNativeSteps = null

vi.mock('./mobile.js', () => ({
  MOBILE: true,
  getNativeTodaySteps: vi.fn(async () => mockNativeSteps),
  getNativeStepStatus: vi.fn(async () => ({ available: true, hasPermission: true, steps: 5000, backgroundTracking: true })),
  requestNativeStepPermission: vi.fn(async () => ({ granted: true })),
  startNativeStepListener: vi.fn(async () => () => {}),
  setNativeBackgroundTracking: vi.fn(async () => true),
  requestNativeIgnoreBatteryOptimization: vi.fn(async () => true),
}))

import { syncSensorSteps } from './steps.js'
import { todayISO } from './format.js'

describe('syncSensorSteps background sync', () => {
  it('syncs today steps from numeric sensor result', async () => {
    mockNativeSteps = 4500
    const today = todayISO()
    let state = { stepLog: {} }
    const updateStore = fn => fn(state)

    const res = await syncSensorSteps(updateStore)
    expect(res).toBe(4500)
    expect(state.stepLog[today]).toBe(4500)
  })

  it('syncs both today steps and background history from past days', async () => {
    const today = todayISO()
    mockNativeSteps = {
      steps: 8200,
      history: {
        '2026-10-14': 6400,
        '2026-10-15': 9100,
      },
    }
    let state = {
      stepLog: {
        '2026-10-14': 2000, // lower than background history
        '2026-10-15': 10000, // higher than background history (manual entry, must not decrease)
      },
    }
    const updateStore = fn => fn(state)

    const res = await syncSensorSteps(updateStore)
    expect(res).toBe(8200)
    expect(state.stepLog['2026-10-14']).toBe(6400) // updated to higher background count
    expect(state.stepLog['2026-10-15']).toBe(10000) // preserved higher existing count
    expect(state.stepLog[today]).toBe(8200) // today updated
  })
})
