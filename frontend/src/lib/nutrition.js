// Athletic nutrition and daily macronutrient tracking for Gymava.
// Focuses on high-performance bodybuilding & fitness: calories, protein, carbs, fats.
// 100% offline-first, local-first, date-keyed (YYYY-MM-DD).

export const DEFAULT_MACROS = {
  cal: 2400,
  protein: 160,
  carbs: 260,
  fat: 70,
}

export const NUTRITION_PRESETS = [
  { id: 'whey', name: 'Whey Protein Shake', protein: 25, carbs: 3, fat: 2, cal: 130 },
  { id: 'meal_clean', name: 'Chicken & Rice Meal', protein: 45, carbs: 55, fat: 6, cal: 450 },
  { id: 'breakfast', name: 'Eggs & Oats Breakfast', protein: 30, carbs: 45, fat: 16, cal: 445 },
  { id: 'snack_protein', name: 'Greek Yogurt / Bar', protein: 20, carbs: 20, fat: 5, cal: 205 },
]

/** Normalizes a nutrition entry for a day. */
export function getNutritionForDay(st, isoDate) {
  const entry = st?.nutritionLog?.[isoDate]
  if (!entry) {
    return { cal: 0, protein: 0, carbs: 0, fat: 0, meals: [] }
  }
  return {
    cal: Math.max(0, Math.round(entry.cal || 0)),
    protein: Math.max(0, Math.round(entry.protein || 0)),
    carbs: Math.max(0, Math.round(entry.carbs || 0)),
    fat: Math.max(0, Math.round(entry.fat || 0)),
    meals: Array.isArray(entry.meals) ? entry.meals : [],
  }
}

/** Updates the nutrition log for a day. */
export function setNutritionForDay(st, isoDate, entry) {
  const cur = { ...(st?.nutritionLog || {}) }
  const cal = Math.max(0, Math.round(entry.cal || 0))
  const protein = Math.max(0, Math.round(entry.protein || 0))
  const carbs = Math.max(0, Math.round(entry.carbs || 0))
  const fat = Math.max(0, Math.round(entry.fat || 0))
  const meals = Array.isArray(entry.meals) ? entry.meals : []

  if (cal === 0 && protein === 0 && carbs === 0 && fat === 0 && meals.length === 0) {
    delete cur[isoDate]
    return cur
  }

  cur[isoDate] = { cal, protein, carbs, fat, meals }
  return cur
}

/** Quick adds macros or calories directly to today's totals. */
export function addQuickMacro(nutritionLog, delta, isoDate) {
  const curLog = { ...(nutritionLog || {}) }
  const existing = curLog[isoDate] || { cal: 0, protein: 0, carbs: 0, fat: 0, meals: [] }

  const nextCal = Math.max(0, Math.round((existing.cal || 0) + (delta.cal || 0)))
  const nextProtein = Math.max(0, Math.round((existing.protein || 0) + (delta.protein || 0)))
  const nextCarbs = Math.max(0, Math.round((existing.carbs || 0) + (delta.carbs || 0)))
  const nextFat = Math.max(0, Math.round((existing.fat || 0) + (delta.fat || 0)))

  let meals = Array.isArray(existing.meals) ? [...existing.meals] : []
  if (delta.name) {
    meals.push({
      id: 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      name: delta.name,
      cal: Math.round(delta.cal || 0),
      protein: Math.round(delta.protein || 0),
      carbs: Math.round(delta.carbs || 0),
      fat: Math.round(delta.fat || 0),
      at: new Date().toISOString(),
    })
  }

  curLog[isoDate] = {
    cal: nextCal,
    protein: nextProtein,
    carbs: nextCarbs,
    fat: nextFat,
    meals,
  }
  return curLog
}

/** Removes a logged meal and subtracts its values from the daily total. */
export function removeMeal(nutritionLog, mealId, isoDate) {
  const curLog = { ...(nutritionLog || {}) }
  const existing = curLog[isoDate]
  if (!existing || !Array.isArray(existing.meals)) return curLog

  const meal = existing.meals.find(m => m.id === mealId)
  if (!meal) return curLog

  const meals = existing.meals.filter(m => m.id !== mealId)
  const cal = Math.max(0, (existing.cal || 0) - (meal.cal || 0))
  const protein = Math.max(0, (existing.protein || 0) - (meal.protein || 0))
  const carbs = Math.max(0, (existing.carbs || 0) - (meal.carbs || 0))
  const fat = Math.max(0, (existing.fat || 0) - (meal.fat || 0))

  if (cal === 0 && protein === 0 && carbs === 0 && fat === 0 && meals.length === 0) {
    delete curLog[isoDate]
    return curLog
  }

  curLog[isoDate] = { cal, protein, carbs, fat, meals }
  return curLog
}

/** Calculates total calories from macronutrients using 4/4/9 athletic rule. */
export function calcMacroCalories(protein, carbs, fat) {
  return Math.round((protein || 0) * 4 + (carbs || 0) * 4 + (fat || 0) * 9)
}

/** Calculates percentage split of calories (e.g. 30% Protein, 50% Carbs, 20% Fat). */
export function macroRatios(protein, carbs, fat) {
  const pCal = (protein || 0) * 4
  const cCal = (carbs || 0) * 4
  const fCal = (fat || 0) * 9
  const total = pCal + cCal + fCal
  if (total <= 0) return { pPct: 0, cPct: 0, fPct: 0 }
  return {
    pPct: Math.round((pCal / total) * 100),
    cPct: Math.round((cCal / total) * 100),
    fPct: Math.round((fCal / total) * 100),
  }
}

/** Calculates progress towards macro targets. */
export function calcMacroProgress(current, target) {
  const cur = current || { cal: 0, protein: 0, carbs: 0, fat: 0 }
  const tgt = target || DEFAULT_MACROS

  const calPct = tgt.cal ? Math.round((cur.cal / tgt.cal) * 100) : 0
  const proteinPct = tgt.protein ? Math.round((cur.protein / tgt.protein) * 100) : 0
  const carbsPct = tgt.carbs ? Math.round((cur.carbs / tgt.carbs) * 100) : 0
  const fatPct = tgt.fat ? Math.round((cur.fat / tgt.fat) * 100) : 0

  return {
    calPct,
    proteinPct,
    carbsPct,
    fatPct,
    calRemaining: Math.max(0, tgt.cal - cur.cal),
    proteinRemaining: Math.max(0, tgt.protein - cur.protein),
    carbsRemaining: Math.max(0, tgt.carbs - cur.carbs),
    fatRemaining: Math.max(0, tgt.fat - cur.fat),
  }
}

/** Returns the last N days of nutrition history. */
export function recentNutritionHistory(st, days = 7) {
  const result = []
  const today = new Date()
  const targets = st?.macroTargets || DEFAULT_MACROS

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const iso = d.toISOString().slice(0, 10)
    const data = getNutritionForDay(st, iso)
    result.push({
      iso,
      cal: data.cal,
      protein: data.protein,
      carbs: data.carbs,
      fat: data.fat,
      calTarget: targets.cal,
      proteinTarget: targets.protein,
      mealsCount: data.meals.length,
    })
  }
  return result
}
