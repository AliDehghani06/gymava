/**
 * Filters the application state by an inclusive date range (YYYY-MM-DD).
 * Useful for scoped backups (e.g., past month, past 3 months) or sharing specific mesocycle history.
 */
export function filterStateByDateRange(state, { startDate, endDate } = {}) {
  if (!state || typeof state !== 'object') return state
  if (!startDate && !endDate) return structuredClone(state)

  const copy = structuredClone(state)

  const inRange = iso => {
    if (!iso) return false
    const d = String(iso).slice(0, 10)
    if (startDate && d < startDate) return false
    if (endDate && d > endDate) return false
    return true
  }

  // 1. Workouts
  copy.workouts = (copy.workouts || []).filter(w => inRange(w?.d))

  // 2. Bodyweight
  copy.bodyweight = (copy.bodyweight || []).filter(bw => inRange(bw?.d))

  // 3. Measurements
  copy.measurements = (copy.measurements || []).filter(m => inRange(m?.d))

  // 4. Daily lifestyle and wellness logs
  const dateLogKeys = ['stepLog', 'waterLog', 'sleepLog', 'nutritionLog', 'habitsLog', 'stepManual']
  for (const k of dateLogKeys) {
    if (copy[k] && typeof copy[k] === 'object') {
      const filtered = {}
      for (const [date, val] of Object.entries(copy[k])) {
        if (inRange(date)) {
          filtered[date] = val
        }
      }
      copy[k] = filtered
    }
  }

  // 5. Best exercise weights
  if (copy.exWeights && typeof copy.exWeights === 'object') {
    const filteredWeights = {}
    for (const [id, rec] of Object.entries(copy.exWeights)) {
      if (!rec?.d || inRange(rec.d)) {
        filteredWeights[id] = rec
      }
    }
    copy.exWeights = filteredWeights
  }

  // 6. Routines: Keep active routines plus any routines referenced by the retained workouts
  const referencedRoutineIds = new Set(copy.workouts.map(w => w?.routineId).filter(Boolean))
  copy.routines = (copy.routines || []).filter(r => !r.archived || referencedRoutineIds.has(r.id))

  // 7. Custom exercises: Keep custom exercises used in included workouts or included routines
  const usedExIds = new Set([
    ...copy.routines.flatMap(r => (r.ex || []).map(e => e.id)),
    ...copy.workouts.flatMap(w => (w.entries || []).map(e => e.id)),
  ])
  copy.customEx = (copy.customEx || []).filter(c => usedExIds.has(c.id) || !c.archived)

  return copy
}
