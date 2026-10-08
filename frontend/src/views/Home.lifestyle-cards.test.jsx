// @vitest-environment happy-dom
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { useStore } from '../store/useStore.js'
import Home from './Home.jsx'

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }))
vi.mock('../sheets.jsx', () => ({
  starterPlanSheet: vi.fn(), bwSheet: vi.fn(), goalSheet: vi.fn(), dayOverrideSheet: vi.fn(),
  calendarSheet: vi.fn(), startFlow: vi.fn(), bwDeltaColor: () => '',
  waterSheet: vi.fn(), habitsSheet: vi.fn(), measurementsSheet: vi.fn(), weighInsSheet: vi.fn(),
}))

let host, root
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(() => { act(() => root.unmount()); host.remove() })

const mountWith = ({ showWaterCard, showHabitsCard } = {}) => {
  useStore.setState(s => ({
    S: {
      ...s.S,
      routines: [],
      workouts: [],
      bodyweight: [],
      dayPlan: {},
      week: {},
      active: null,
      showWaterCard,
      showHabitsCard,
      waterTarget: 2500,
      waterQuickStep: 250,
      waterLog: {},
      habitsLog: {},
    },
    user: null,
  }))
  act(() => root.render(<Home />))
}

const headingByText = text => [...host.querySelectorAll('h2')].find(el => el.textContent.includes(text))

describe('Home lifestyle & athletic habits cards', () => {
  it('shows hydration and habits cards by default', () => {
    mountWith({})
    expect(headingByText('Hydration')).toBeTruthy()
    expect(headingByText('Athletic Habits & Supplements')).toBeTruthy()
  })

  it('hides hydration card when showWaterCard is false', () => {
    mountWith({ showWaterCard: false, showHabitsCard: true })
    expect(headingByText('Hydration')).toBeFalsy()
    expect(headingByText('Athletic Habits & Supplements')).toBeTruthy()
  })

  it('hides habits card when showHabitsCard is false', () => {
    mountWith({ showWaterCard: true, showHabitsCard: false })
    expect(headingByText('Hydration')).toBeTruthy()
    expect(headingByText('Athletic Habits & Supplements')).toBeFalsy()
  })

  it('quick logs water when +250 ml button is clicked', () => {
    mountWith({})
    const quickBtn = host.querySelector('.water-quick-btn')
    expect(quickBtn).toBeTruthy()
    act(() => quickBtn.click())
    const state = useStore.getState().S
    const values = Object.values(state.waterLog || {})
    expect(values.length).toBe(1)
    expect(values[0]).toBe(250)
  })

  it('toggles habit completion when habit chip is clicked', () => {
    mountWith({})
    const chip = host.querySelector('.habit-chip')
    expect(chip).toBeTruthy()
    act(() => chip.click())
    const state = useStore.getState().S
    const dayHabits = Object.values(state.habitsLog || {})[0] || []
    expect(dayHabits.length).toBe(1)
  })

  it('shows body composition tag and circumference chips when measurements exist', () => {
    useStore.setState(s => ({
      S: {
        ...s.S,
        routines: [],
        workouts: [],
        bodyweight: [{ d: '2026-10-08', w: 80 }],
        dayPlan: {},
        week: {},
        active: null,
        measurements: [{ d: '2026-10-08', fat: 15, waist: 82, arms: 38 }],
      },
      user: null,
    }))
    act(() => root.render(<Home />))
    const text = host.textContent
    expect(text).toContain('15% Fat')
    expect(text).toContain('Waist: 82 cm')
    expect(text).toContain('Arms: 38 cm')
  })

  it('opens measurements sheet when Metrics button is clicked', async () => {
    const { measurementsSheet } = await import('../sheets.jsx')
    useStore.setState(s => ({
      S: {
        ...s.S,
        routines: [],
        workouts: [],
        bodyweight: [{ d: '2026-10-08', w: 80 }],
        dayPlan: {},
        week: {},
        active: null,
      },
      user: null,
    }))
    act(() => root.render(<Home />))
    const metricsBtn = [...host.querySelectorAll('button')].find(b => b.textContent.includes('Metrics'))
    expect(metricsBtn).toBeTruthy()
    act(() => metricsBtn.click())
    expect(measurementsSheet).toHaveBeenCalled()
  })
})
