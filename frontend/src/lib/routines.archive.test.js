import { describe, it, expect } from 'vitest'
import {
  archiveRoutine,
  unarchiveRoutine,
  createRoutineFolder,
  renameRoutineFolder,
  archiveFolder,
  unarchiveFolder,
  deleteRoutineFolder,
  setRoutineFolder,
  isRoutineArchived,
} from './routines.js'

describe('Routine folders and archiving', () => {
  it('creates and renames folders', () => {
    const s = { routineFolders: [] }
    const f = createRoutineFolder(s, 'ماه اول')
    expect(s.routineFolders).toHaveLength(1)
    expect(s.routineFolders[0].name).toBe('ماه اول')
    expect(s.routineFolders[0].archived).toBe(false)

    renameRoutineFolder(s, f.id, 'ماه اول - هایپرتروفی')
    expect(s.routineFolders[0].name).toBe('ماه اول - هایپرتروفی')
  })

  it('assigns routines to folders', () => {
    const s = {
      routineFolders: [{ id: 'f1', name: 'Month 1' }],
      routines: [{ id: 'r1', name: 'Push' }],
    }
    setRoutineFolder(s, 'r1', 'f1')
    expect(s.routines[0].folderId).toBe('f1')

    setRoutineFolder(s, 'r1', null)
    expect(s.routines[0].folderId).toBeNull()
  })

  it('archives and unarchives individual routines and detaches from week', () => {
    const s = {
      routines: [{ id: 'r1', name: 'Leg Day' }],
      week: { 1: ['r1'] },
      dayPlan: { '2026-11-23': 'r1' },
    }
    archiveRoutine(s, 'r1')
    expect(s.routines[0].archived).toBe(true)
    expect(s.routines[0].archivedAt).toBeDefined()
    expect(s.week[1]).toBeUndefined()
    expect(s.dayPlan['2026-11-23']).toBeUndefined()

    unarchiveRoutine(s, 'r1')
    expect(s.routines[0].archived).toBe(false)
    expect(s.routines[0].archivedAt).toBeUndefined()
  })

  it('archives and unarchives entire folder along with member routines', () => {
    const s = {
      routineFolders: [{ id: 'f1', name: 'Month 1', archived: false }],
      routines: [
        { id: 'r1', name: 'Day 1', folderId: 'f1' },
        { id: 'r2', name: 'Day 2', folderId: 'f1' },
        { id: 'r3', name: 'Other', folderId: null },
      ],
      week: { 0: ['r1'], 2: ['r3'] },
    }

    archiveFolder(s, 'f1')
    expect(s.routineFolders[0].archived).toBe(true)
    expect(s.routines[0].archived).toBe(true)
    expect(s.routines[1].archived).toBe(true)
    expect(s.routines[2].archived).toBeUndefined()
    expect(s.week[0]).toBeUndefined()
    expect(s.week[2]).toEqual(['r3'])

    expect(isRoutineArchived(s.routines[0], s.routineFolders)).toBe(true)
    expect(isRoutineArchived(s.routines[2], s.routineFolders)).toBe(false)

    unarchiveFolder(s, 'f1')
    expect(s.routineFolders[0].archived).toBe(false)
    expect(s.routines[0].archived).toBe(false)
    expect(s.routines[1].archived).toBe(false)
  })

  it('deletes folder and either deletes or detaches member routines', () => {
    const s = {
      routineFolders: [{ id: 'f1', name: 'Month 1' }],
      routines: [{ id: 'r1', name: 'Day 1', folderId: 'f1' }],
    }
    deleteRoutineFolder(s, 'f1', { deleteRoutines: false })
    expect(s.routineFolders).toHaveLength(0)
    expect(s.routines[0].folderId).toBeNull()
  })
})
