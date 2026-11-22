// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { exportBackupSheet } from './sheets.jsx'
import { useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }))

const mocks = vi.hoisted(() => ({
  shareExport: vi.fn(),
  shareExportBlob: vi.fn(),
  toast: vi.fn(),
}))

vi.mock('./lib/mobile.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    MOBILE: false,
    shareExport: (...a) => mocks.shareExport(...a),
    shareExportBlob: (...a) => mocks.shareExportBlob(...a),
  }
})

describe('exportBackupSheet (Advanced Date Range Export)', () => {
  let host, root

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    vi.clearAllMocks()
    host = document.createElement('div')
    document.body.appendChild(host)
    root = createRoot(host)

    useStore.setState({
      S: {
        workouts: [
          { id: 'w1', d: '2026-08-01', routineId: 'r1', entries: [{ id: 'bench' }] },
          { id: 'w2', d: '2026-11-01', routineId: 'r2', entries: [{ id: 'squat' }] },
        ],
        bodyweight: [
          { d: '2026-08-01', w: 80 },
          { d: '2026-11-01', w: 78 },
        ],
        routines: [
          { id: 'r1', name: 'Summer', ex: [] },
          { id: 'r2', name: 'Autumn', ex: [] },
        ],
        stepLog: {
          '2026-08-01': 5000,
          '2026-11-01': 9000,
        },
      },
      user: null,
    })
  })

  afterEach(() => {
    act(() => root.unmount())
    host.remove()
  })

  it('renders range options and summary of workouts', () => {
    let sheetContent
    useUI.setState({
      openSheet: fn => {
        sheetContent = fn(() => {})
      },
      toast: mocks.toast,
    })

    act(() => {
      exportBackupSheet()
    })

    act(() => {
      root.render(sheetContent)
    })

    expect(host.textContent).toContain('Export backup')
    expect(host.textContent).toContain('All time (Full backup)')
    expect(host.textContent).toContain('Past 30 days (1 month)')
    expect(host.textContent).toContain('2 workouts')
  })
})
