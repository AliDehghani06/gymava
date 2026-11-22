// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useStore } from '../store/useStore.js'
import Plan from './Plan.jsx'

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }))
vi.mock('../sheets.jsx', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    dayAssignSheet: vi.fn(),
    dayAddRoutineSheet: vi.fn(),
    starterPlanSheet: vi.fn(),
    planToolsSheet: vi.fn(),
    confirmSheet: ({ onConfirm }) => onConfirm(),
  }
})

describe('Plan folders and archive UI', () => {
  let host, root

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    host = document.createElement('div')
    document.body.appendChild(host)
    root = createRoot(host)

    useStore.setState({
      S: {
        routines: [
          { id: 'r1', name: 'Day 1 Push', folderId: 'f1', ex: [] },
          { id: 'r2', name: 'Day 2 Pull', folderId: 'f1', ex: [] },
          { id: 'r3', name: 'Old Plan', folderId: null, archived: true, ex: [] },
        ],
        routineFolders: [
          { id: 'f1', name: 'Month 1', archived: false },
        ],
        week: {},
        dayPlan: {},
      },
      user: null,
    })
  })

  afterEach(() => {
    act(() => root.unmount())
    host.remove()
  })

  it('renders folders and separates archived routines', () => {
    act(() => {
      root.render(<Plan />)
    })

    expect(host.textContent).toContain('Month 1')
    expect(host.textContent).toContain('Day 1 Push')
    expect(host.textContent).toContain('Day 2 Pull')

    // Archived routine r3 is not in the active view
    expect(host.textContent).not.toContain('Old Plan')

    // Segmented tabs for Active and Archived are shown
    const archivedTab = [...host.querySelectorAll('button')].find(b => b.textContent.includes('Archived'))
    expect(archivedTab).toBeTruthy()

    // Switch to Archived tab
    act(() => {
      archivedTab.click()
    })

    expect(host.textContent).toContain('Old Plan')
    expect(host.textContent).toContain('Restore')
  })
})
