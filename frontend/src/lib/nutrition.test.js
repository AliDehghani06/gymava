import { describe, it, expect } from 'vitest'
import {
  DEFAULT_MACROS,
  getNutritionForDay,
  setNutritionForDay,
  addQuickMacro,
  removeMeal,
  calcMacroCalories,
  macroRatios,
  calcMacroProgress,
  recentNutritionHistory,
} from './nutrition.js'

describe('Athletic Nutrition and Macro Tracking', () => {
  it('reads and normalizes empty or missing nutrition entry', () => {
    const empty = getNutritionForDay({}, '2026-10-08')
    expect(empty).toEqual({ cal: 0, protein: 0, carbs: 0, fat: 0, meals: [] })
  })

  it('updates and deletes empty nutrition for day', () => {
    let log = setNutritionForDay({}, '2026-10-08', { cal: 2200, protein: 170, carbs: 240, fat: 60 })
    expect(log['2026-10-08']).toMatchObject({ cal: 2200, protein: 170, carbs: 240, fat: 60 })

    log = setNutritionForDay({ nutritionLog: log }, '2026-10-08', { cal: 0, protein: 0, carbs: 0, fat: 0, meals: [] })
    expect(log['2026-10-08']).toBeUndefined()
  })

  it('adds quick macros and creates meal entries', () => {
    let log = {}
    log = addQuickMacro(log, { cal: 150, protein: 25, carbs: 4, fat: 2, name: 'Whey Protein' }, '2026-10-08')
    expect(log['2026-10-08'].cal).toBe(150)
    expect(log['2026-10-08'].protein).toBe(25)
    expect(log['2026-10-08'].meals).toHaveLength(1)
    expect(log['2026-10-08'].meals[0].name).toBe('Whey Protein')

    log = addQuickMacro(log, { cal: 400, protein: 35, carbs: 40, fat: 10 }, '2026-10-08')
    expect(log['2026-10-08'].cal).toBe(550)
    expect(log['2026-10-08'].protein).toBe(60)
    expect(log['2026-10-08'].meals).toHaveLength(1) // unnamed quick add didn't add a meal
  })

  it('removes meal and updates daily totals correctly', () => {
    let log = addQuickMacro({}, { cal: 200, protein: 30, carbs: 5, fat: 3, name: 'Shake' }, '2026-10-08')
    const mealId = log['2026-10-08'].meals[0].id
    log = removeMeal(log, mealId, '2026-10-08')
    expect(log['2026-10-08']).toBeUndefined() // became empty
  })

  it('calculates calories and macro distribution percentage', () => {
    const cals = calcMacroCalories(100, 200, 50)
    // 100*4 + 200*4 + 50*9 = 400 + 800 + 450 = 1650
    expect(cals).toBe(1650)

    const ratios = macroRatios(100, 200, 50)
    expect(ratios.pPct).toBe(24) // 400/1650 = 24.2%
    expect(ratios.cPct).toBe(48) // 800/1650 = 48.4%
    expect(ratios.fPct).toBe(27) // 450/1650 = 27.2%
  })

  it('calculates progress and remaining amounts accurately', () => {
    const prog = calcMacroProgress(
      { cal: 2000, protein: 120, carbs: 200, fat: 50 },
      DEFAULT_MACROS
    )
    expect(prog.calPct).toBe(Math.round((2000 / 2400) * 100))
    expect(prog.proteinPct).toBe(Math.round((120 / 160) * 100))
    expect(prog.calRemaining).toBe(400)
    expect(prog.proteinRemaining).toBe(40)
  })

  it('generates 7-day nutrition history', () => {
    const hist = recentNutritionHistory({}, 7)
    expect(hist).toHaveLength(7)
    expect(hist[6].cal).toBe(0)
    expect(hist[6].protein).toBe(0)
  })
})
