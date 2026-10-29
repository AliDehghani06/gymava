// Daily steps, NEAT (Non-Exercise Activity Thermogenesis), and active distance tracking for Gymava.
// 100% offline-first, local-first, date-keyed (YYYY-MM-DD).

import {
  getNativeStepStatus,
  requestNativeStepPermission,
  getNativeTodaySteps,
  startNativeStepListener,
  setNativeBackgroundTracking,
  requestNativeIgnoreBatteryOptimization,
} from './mobile.js'
import { todayISO } from './format.js'

export const DEFAULT_STEP_TARGET = 10000

/** Calculates estimated distance (km) and active calories burned based on steps. */
export function calcStepMetrics(steps, userWeightKg = 75) {
  const s = Math.max(0, Math.round(steps || 0))
  // Average stride length is ~0.78m -> 1,000 steps = 0.78 km
  const distanceKm = Math.round(s * 0.00078 * 100) / 100
  // Average walking burn: ~0.04 kcal per step for a 70-80kg adult -> 10,000 steps = ~400 kcal
  const activeKcal = Math.round(s * 0.04 * (userWeightKg / 75))
  return { distanceKm, activeKcal }
}

/** Normalizes a step log entry for a day. */
export function getStepsForDay(st, isoDate) {
  const entry = st?.stepLog?.[isoDate]
  const steps = typeof entry === 'number' ? Math.max(0, Math.round(entry)) : Math.max(0, Math.round(entry?.steps || 0))
  const { distanceKm, activeKcal } = calcStepMetrics(steps)
  return { steps, distanceKm, activeKcal }
}

/** Updates the step log for a given day. */
export function setStepsForDay(st, isoDate, steps) {
  const cur = { ...(st?.stepLog || {}) }
  const val = Math.max(0, Math.round(steps || 0))
  if (val === 0) {
    delete cur[isoDate]
  } else {
    cur[isoDate] = val
  }
  return cur
}

/** Adds or subtracts steps for a given day. */
export function addSteps(stepLog, deltaSteps, isoDate) {
  const curLog = { ...(stepLog || {}) }
  const current = typeof curLog[isoDate] === 'number' ? curLog[isoDate] : (curLog[isoDate]?.steps || 0)
  const next = Math.max(0, Math.round(current + (deltaSteps || 0)))
  if (next === 0) {
    delete curLog[isoDate]
  } else {
    curLog[isoDate] = next
  }
  return curLog
}

/** Computes progress towards the daily step target. */
export function stepProgress(steps, target = DEFAULT_STEP_TARGET) {
  const s = Math.max(0, Math.round(steps || 0))
  const t = Math.max(1, Math.round(target || DEFAULT_STEP_TARGET))
  const pct = Math.round((s / t) * 100)
  const remaining = Math.max(0, t - s)
  return {
    pct,
    remaining,
    achieved: s >= t,
  }
}

/** Returns the last N days of step history. */
export function recentStepHistory(st, days = 7) {
  const result = []
  const today = new Date()
  const target = st?.stepTarget || DEFAULT_STEP_TARGET

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const iso = d.toISOString().slice(0, 10)
    const { steps, distanceKm, activeKcal } = getStepsForDay(st, iso)
    result.push({
      iso,
      steps,
      target,
      distanceKm,
      activeKcal,
      achieved: steps >= target,
    })
  }
  return result
}

/**
 * Synchronizes today's step count and any historical dates recorded in the background.
 * Takes the maximum between existing recorded steps and the hardware sensor reading,
 * so manual additions or sensor counts are never lost.
 */
export async function syncSensorSteps(updateStore) {
  try {
    const res = await getNativeTodaySteps()
    if (!res) return null
    const sensorSteps = typeof res === 'number' ? res : res.steps
    const history = typeof res === 'object' ? res.history : null

    if (typeof sensorSteps === 'number' && sensorSteps >= 0 && typeof updateStore === 'function') {
      const today = todayISO()
      updateStore(s => {
        // Sync historical background days
        if (history && typeof history === 'object') {
          for (const [date, hSteps] of Object.entries(history)) {
            if (date && typeof hSteps === 'number' && hSteps > 0 && date !== today) {
              const cur = s.stepLog?.[date]
              const currentSteps = typeof cur === 'number' ? cur : (cur?.steps || 0)
              if (hSteps > currentSteps) {
                s.stepLog = setStepsForDay(s, date, hSteps)
              }
            }
          }
        }

        // Sync today - account for manual steps so treadmill / non-phone steps are preserved
        const manual = s.stepManual?.[today] || 0
        const cur = s.stepLog?.[today]
        const currentSteps = typeof cur === 'number' ? cur : (cur?.steps || 0)
        const targetSteps = manual > 0 ? (sensorSteps + manual) : Math.max(sensorSteps, currentSteps)
        if (targetSteps !== currentSteps) {
          s.stepLog = setStepsForDay(s, today, targetSteps)
        }
      })
      return sensorSteps
    }
  } catch (e) {
    // silently ignore errors
  }
  return null
}

export {
  getNativeStepStatus,
  requestNativeStepPermission,
  getNativeTodaySteps,
  startNativeStepListener,
  setNativeBackgroundTracking,
  requestNativeIgnoreBatteryOptimization,
}
