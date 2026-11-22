import { describe, it, expect } from 'vitest'
import { filterStateByDateRange } from './backup-filter.js'

describe('filterStateByDateRange', () => {
  const sampleState = {
    workouts: [
      { id: 'w1', d: '2026-09-01', routineId: 'r1', entries: [{ id: 'bench' }] },
      { id: 'w2', d: '2026-10-15', routineId: 'r2', entries: [{ id: 'squat' }] },
      { id: 'w3', d: '2026-11-20', routineId: 'r3', entries: [{ id: 'deadlift' }] },
    ],
    bodyweight: [
      { d: '2026-09-01', w: 80 },
      { d: '2026-10-15', w: 79.5 },
      { d: '2026-11-20', w: 79 },
    ],
    measurements: [
      { d: '2026-09-01', chest: 100 },
      { d: '2026-10-15', chest: 102 },
    ],
    stepLog: {
      '2026-09-01': 5000,
      '2026-10-15': 8000,
      '2026-11-20': 10000,
    },
    routines: [
      { id: 'r1', name: 'September Plan', archived: true, ex: [] },
      { id: 'r2', name: 'October Plan', archived: true, ex: [] },
      { id: 'r3', name: 'Current Plan', archived: false, ex: [] },
    ],
    customEx: [],
  }

  it('returns full state if no range specified', () => {
    const res = filterStateByDateRange(sampleState)
    expect(res.workouts).toHaveLength(3)
    expect(res.bodyweight).toHaveLength(3)
    expect(Object.keys(res.stepLog)).toHaveLength(3)
  })

  it('filters workouts, bodyweight, and stepLog within date range', () => {
    const res = filterStateByDateRange(sampleState, {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
    })
    expect(res.workouts).toHaveLength(1)
    expect(res.workouts[0].id).toBe('w2')
    expect(res.bodyweight).toHaveLength(1)
    expect(res.bodyweight[0].d).toBe('2026-10-15')
    expect(res.stepLog).toEqual({ '2026-10-15': 8000 })
    expect(res.measurements).toHaveLength(1)
    // Routine r2 is referenced by w2, so it is kept even if archived
    expect(res.routines.map(r => r.id)).toContain('r2')
    // Active routine r3 is also kept
    expect(res.routines.map(r => r.id)).toContain('r3')
    // Unreferenced archived routine r1 is excluded
    expect(res.routines.map(r => r.id)).not.toContain('r1')
  })
})
