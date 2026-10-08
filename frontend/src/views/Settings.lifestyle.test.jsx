// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Settings from './Settings.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const sheetMocks = vi.hoisted(() => ({
  habitsSheet: vi.fn(),
  waterSheet: vi.fn(),
  measurementsSheet: vi.fn(),
  sleepSheet: vi.fn(),
  nutritionSheet: vi.fn(),
  stepsSheet: vi.fn(),
}))
vi.mock('../sheets.jsx', () => ({
  starterPlanSheet: vi.fn(),
  confirmSheet: vi.fn(),
  importFromApp: vi.fn(),
  importFromHevy: vi.fn(),
  equipmentProfileSheet: vi.fn(),
  plateInventorySheet: vi.fn(),
  menuSheet: vi.fn(),
  habitsSheet: sheetMocks.habitsSheet,
  waterSheet: sheetMocks.waterSheet,
  measurementsSheet: sheetMocks.measurementsSheet,
  sleepSheet: sheetMocks.sleepSheet,
  nutritionSheet: sheetMocks.nutritionSheet,
  stepsSheet: sheetMocks.stepsSheet,
}))

const mocks = vi.hoisted(() => {
  const state = { S: null }
  state.snapshot = () => ({
    S: state.S,
    user: null,
    coachLocal: null,
    config: {},
    update: mut => {
      const next = structuredClone(state.S)
      mut(next)
      state.S = next
    },
    replaceState: vi.fn(), setUser: vi.fn(), pullState: vi.fn(), pushState: vi.fn(),
    resetDemo: vi.fn(),
  })
  return state
})
vi.mock('../store/useStore.js', () => {
  const useStore = selector => selector ? selector(mocks.snapshot()) : mocks.snapshot()
  useStore.getState = mocks.snapshot
  return { useStore, DEF: { reminder: { time: '17:30' } }, hasData: () => false }
})
vi.mock('../store/useUI.js', () => {
  const snap = () => ({ toast: vi.fn(), openSheet: vi.fn() })
  const useUI = selector => selector ? selector(snap()) : snap()
  useUI.getState = snap
  return { useUI }
})
vi.mock('react-router-dom', () => ({ useNavigate: () => () => {} }))
vi.mock('../lib/api.js', () => ({
  api: vi.fn(), webauthnOK: () => false, passkeyLogin: vi.fn(), passkeyRegister: vi.fn(), IS_ANDROID: false,
}))
vi.mock('../lib/push.js', () => ({ pushSupported: () => false, enablePush: vi.fn(), disablePush: vi.fn(), sendTestPush: vi.fn() }))
vi.mock('../lib/wakelock.js', () => ({ wakeLockSupported: () => false }))

let host, root

beforeEach(() => {
  mocks.S = {
    unit: 'kg',
    showWaterCard: true,
    waterTarget: 2500,
    showHabitsCard: true,
    showReadinessCard: true,
    sleepTarget: 8,
    showNutritionCard: true,
    macroTargets: { cal: 2400, protein: 160 },
    showStepsCard: true,
    stepTarget: 10000,
  }
  sheetMocks.habitsSheet.mockClear()
  sheetMocks.waterSheet.mockClear()
  sheetMocks.sleepSheet.mockClear()
  sheetMocks.nutritionSheet.mockClear()
  sheetMocks.stepsSheet.mockClear()
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

const renderSettings = () => {
  act(() => root.render(<Settings />))
}

describe('Settings lifestyle and habits controls', () => {
  it('renders water and habits settings rows', () => {
    renderSettings()
    const text = host.textContent
    expect(text).toContain('Water hydration')
    expect(text).toContain('Daily water goal')
    expect(text).toContain('Athletic habits & supplements')
    expect(text).toContain('Manage habits')
  })

  it('toggles water card setting', () => {
    renderSettings()
    const waterRow = [...host.querySelectorAll('.lrow')].find(r => r.textContent.includes('Water hydration'))
    const switchEl = waterRow.querySelector('input[type="checkbox"]') || waterRow.querySelector('[role="switch"]') || waterRow.querySelector('button')
    expect(switchEl).toBeTruthy()
    act(() => switchEl.click())
    expect(mocks.S.showWaterCard).toBe(false)
  })

  it('toggles habits card setting', () => {
    renderSettings()
    const habitsRow = [...host.querySelectorAll('.lrow')].find(r => r.textContent.includes('Athletic habits & supplements'))
    const switchEl = habitsRow.querySelector('input[type="checkbox"]') || habitsRow.querySelector('[role="switch"]') || habitsRow.querySelector('button')
    expect(switchEl).toBeTruthy()
    act(() => switchEl.click())
    expect(mocks.S.showHabitsCard).toBe(false)
  })

  it('opens habits sheet when Manage habits row is clicked', () => {
    renderSettings()
    const manageRow = [...host.querySelectorAll('.lrow')].find(r => r.textContent.includes('Manage habits'))
    expect(manageRow).toBeTruthy()
    act(() => manageRow.click())
    expect(sheetMocks.habitsSheet).toHaveBeenCalled()
  })

  it('renders body measurements settings row and opens sheet on click', () => {
    renderSettings()
    const measRow = [...host.querySelectorAll('.lrow')].find(r => r.textContent.includes('Body measurements & composition'))
    expect(measRow).toBeTruthy()
    act(() => measRow.click())
    expect(sheetMocks.measurementsSheet).toHaveBeenCalled()
  })

  it('changes circumference measurement unit from cm to in', () => {
    renderSettings()
    const unitRow = [...host.querySelectorAll('.lrow')].find(r => r.textContent.includes('Measurement unit'))
    expect(unitRow).toBeTruthy()
    const inBtn = [...unitRow.querySelectorAll('button')].find(b => b.textContent === 'in')
    expect(inBtn).toBeTruthy()
    act(() => inBtn.click())
    expect(mocks.S.circUnit).toBe('in')
  })

  it('renders athletic readiness and sleep settings', () => {
    renderSettings()
    const text = host.textContent
    expect(text).toContain('Athletic readiness & sleep')
    expect(text).toContain('Nightly sleep target')
    expect(text).toContain('Sleep & recovery details')
  })

  it('toggles athletic readiness card setting', () => {
    renderSettings()
    const readinessRow = [...host.querySelectorAll('.lrow')].find(r => r.textContent.includes('Athletic readiness & sleep'))
    const switchEl = readinessRow.querySelector('input[type="checkbox"]') || readinessRow.querySelector('[role="switch"]') || readinessRow.querySelector('button')
    expect(switchEl).toBeTruthy()
    act(() => switchEl.click())
    expect(mocks.S.showReadinessCard).toBe(false)
  })

  it('opens sleep sheet when Sleep & recovery details row is clicked', () => {
    renderSettings()
    const sleepRow = [...host.querySelectorAll('.lrow')].find(r => r.textContent.includes('Sleep & recovery details'))
    expect(sleepRow).toBeTruthy()
    act(() => sleepRow.click())
    expect(sheetMocks.sleepSheet).toHaveBeenCalled()
  })

  it('renders nutrition and steps settings and toggles them', () => {
    renderSettings()
    const text = host.textContent
    expect(text).toContain('Athletic nutrition & macros')
    expect(text).toContain('Daily calorie target')
    expect(text).toContain('Daily protein target')
    expect(text).toContain('Daily steps & movement')
    expect(text).toContain('Daily step goal')

    const nutrRow = [...host.querySelectorAll('.lrow')].find(r => r.textContent.includes('Athletic nutrition & macros'))
    const nutrSwitch = nutrRow.querySelector('input[type="checkbox"]') || nutrRow.querySelector('[role="switch"]') || nutrRow.querySelector('button')
    act(() => nutrSwitch.click())
    expect(mocks.S.showNutritionCard).toBe(false)

    const stepRow = [...host.querySelectorAll('.lrow')].find(r => r.textContent.includes('Daily steps & movement'))
    const stepSwitch = stepRow.querySelector('input[type="checkbox"]') || stepRow.querySelector('[role="switch"]') || stepRow.querySelector('button')
    act(() => stepSwitch.click())
    expect(mocks.S.showStepsCard).toBe(false)
  })

  it('opens nutrition and steps sheets when clicked', () => {
    renderSettings()
    const nutrRow = [...host.querySelectorAll('.lrow')].find(r => r.textContent.includes('Manage nutrition & meals'))
    expect(nutrRow).toBeTruthy()
    act(() => nutrRow.click())
    expect(sheetMocks.nutritionSheet).toHaveBeenCalled()

    const stepRow = [...host.querySelectorAll('.lrow')].find(r => r.textContent.includes('Step activity details'))
    expect(stepRow).toBeTruthy()
    act(() => stepRow.click())
    expect(sheetMocks.stepsSheet).toHaveBeenCalled()
  })
})
