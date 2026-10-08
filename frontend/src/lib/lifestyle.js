import { todayISO, isoOf } from './format.js'

export const DEFAULT_WATER_TARGET = 2500 // ml (~10 glasses)
export const DEFAULT_WATER_STEP = 250 // ml (~1 standard glass)

export const DEFAULT_HABITS = [
  { id: 'creatine', name: 'Creatine', dose: '5g', icon: 'bolt', category: 'supplement' },
  { id: 'protein', name: 'Protein Target', dose: 'Daily goal', icon: 'dumbbell', category: 'nutrition' },
  { id: 'vitamins', name: 'Multivitamin / Omega-3', dose: 'Daily', icon: 'pill', category: 'supplement' },
  { id: 'stretch', name: 'Mobility & Stretching', dose: '10 min', icon: 'stretch', category: 'recovery' },
]

/**
 * Hydration helpers
 */
export function getWaterForDay(S, iso = todayISO()) {
  if (!S || !S.waterLog) return 0
  const val = Number(S.waterLog[iso])
  return Number.isFinite(val) && val > 0 ? val : 0
}

export function addWater(waterLog = {}, ml = DEFAULT_WATER_STEP, iso = todayISO()) {
  const current = Number(waterLog?.[iso]) || 0
  const next = Math.max(0, Math.round(current + ml))
  return { ...waterLog, [iso]: next }
}

export function setWater(waterLog = {}, ml, iso = todayISO()) {
  const next = Math.max(0, Math.round(Number(ml) || 0))
  return { ...waterLog, [iso]: next }
}

export function getWaterTarget(S) {
  const target = Number(S?.waterTarget)
  return Number.isFinite(target) && target > 0 ? target : DEFAULT_WATER_TARGET
}

export function getWaterQuickStep(S) {
  const step = Number(S?.waterQuickStep)
  return Number.isFinite(step) && step > 0 ? step : DEFAULT_WATER_STEP
}

export function waterProgress(current, target) {
  const c = Math.max(0, Number(current) || 0)
  const t = Math.max(1, Number(target) || DEFAULT_WATER_TARGET)
  const pct = Math.min(100, Math.round((c / t) * 100))
  const remaining = Math.max(0, t - c)
  const met = c >= t
  return { current: c, target: t, pct, remaining, met }
}

export function recentWaterHistory(waterLog = {}, target = DEFAULT_WATER_TARGET, days = 7, refDate = new Date()) {
  const history = []
  for (let i = 0; i < days; i++) {
    const d = new Date(refDate)
    d.setDate(d.getDate() - i)
    const iso = isoOf(d)
    const ml = Number(waterLog?.[iso]) || 0
    const met = ml >= target
    history.push({ iso, ml, target, met, date: d })
  }
  return history
}

/**
 * Athletic Habits & Supplements helpers
 */
export function getHabitsList(S) {
  return Array.isArray(S?.habits) && S.habits.length > 0 ? S.habits : DEFAULT_HABITS
}

export function getCompletedHabitsForDay(S, iso = todayISO()) {
  if (!S?.habitsLog?.[iso]) return []
  return Array.isArray(S.habitsLog[iso]) ? S.habitsLog[iso] : []
}

export function isHabitDone(S, habitId, iso = todayISO()) {
  return getCompletedHabitsForDay(S, iso).includes(habitId)
}

export function toggleHabitDay(habitsLog = {}, habitId, iso = todayISO()) {
  const current = Array.isArray(habitsLog?.[iso]) ? [...habitsLog[iso]] : []
  const idx = current.indexOf(habitId)
  if (idx !== -1) {
    current.splice(idx, 1)
  } else {
    current.push(habitId)
  }
  return { ...habitsLog, [iso]: current }
}

export function habitsProgress(S, iso = todayISO()) {
  const habits = getHabitsList(S)
  const completed = getCompletedHabitsForDay(S, iso)
  const total = habits.length
  const done = habits.filter(h => completed.includes(h.id)).length
  const pct = total ? Math.round((done / total) * 100) : 0
  const allDone = total > 0 && done === total
  return { total, done, pct, allDone }
}

export function habitStreak(habitsLog = {}, habitId, refDate = new Date()) {
  let streak = 0
  const today = isoOf(refDate)
  const todayDone = Array.isArray(habitsLog?.[today]) && habitsLog[today].includes(habitId)

  // Start from today if done, or check if done yesterday to keep streak alive
  let current = new Date(refDate)
  if (!todayDone) {
    current.setDate(current.getDate() - 1)
  }

  while (true) {
    const iso = isoOf(current)
    if (Array.isArray(habitsLog?.[iso]) && habitsLog[iso].includes(habitId)) {
      streak++
      current.setDate(current.getDate() - 1)
    } else {
      break
    }
  }

  return streak
}
