// @vitest-environment happy-dom
import { act } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { waterSheet, habitsSheet, measurementsSheet, sleepSheet, nutritionSheet, stepsSheet } from './sheets.jsx'

describe('Lifestyle sheets invocation', () => {
  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    useUI.setState({ sheets: [], toasts: [] })
    useStore.setState(s => ({
      S: {
        ...s.S,
        waterTarget: 2500,
        waterLog: {},
        habitsLog: {},
        measurements: [],
        sleepLog: {},
        nutritionLog: {},
        stepLog: {},
      }
    }))
  })

  it('waterSheet opens the hydration tracking sheet', () => {
    act(() => waterSheet())
    const sheets = useUI.getState().sheets
    expect(sheets).toHaveLength(1)
    const el = sheets[0].render(() => {})
    expect(el.type.name).toBe('WaterSheet')
  })

  it('habitsSheet opens the habits & supplements sheet', () => {
    act(() => habitsSheet())
    const sheets = useUI.getState().sheets
    expect(sheets).toHaveLength(1)
    const el = sheets[0].render(() => {})
    expect(el.type.name).toBe('HabitsSheet')
  })

  it('measurementsSheet opens the body measurements sheet', () => {
    act(() => measurementsSheet())
    const sheets = useUI.getState().sheets
    expect(sheets).toHaveLength(1)
    const el = sheets[0].render(() => {})
    expect(el.type.name).toBe('MeasurementsSheet')
  })

  it('sleepSheet opens the athletic readiness and sleep sheet', () => {
    act(() => sleepSheet())
    const sheets = useUI.getState().sheets
    expect(sheets).toHaveLength(1)
    const el = sheets[0].render(() => {})
    expect(el.type.name).toBe('SleepSheet')
  })

  it('nutritionSheet opens the nutrition & macros sheet', () => {
    act(() => nutritionSheet())
    const sheets = useUI.getState().sheets
    expect(sheets).toHaveLength(1)
    const el = sheets[0].render(() => {})
    expect(el.type.name).toBe('NutritionSheet')
  })

  it('stepsSheet opens the daily steps & activity sheet', () => {
    act(() => stepsSheet())
    const sheets = useUI.getState().sheets
    expect(sheets).toHaveLength(1)
    const el = sheets[0].render(() => {})
    expect(el.type.name).toBe('StepsSheet')
  })
})


