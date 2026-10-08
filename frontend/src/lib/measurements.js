// Body composition and measurements library.
//
// Circumferences are canonically stored in cm.
// What the user types and sees follows the profile's circumference unit ('cm' or 'in').
// Body fat is stored as a percentage (e.g. 15.2).

export const CM_PER_IN = 2.54

export const MEASUREMENT_PARTS = [
  { id: 'waist', label: 'Waist', icon: 'abs', hint: 'At the navel or narrowest point' },
  { id: 'chest', label: 'Chest', icon: 'figureStrength', hint: 'Across the fullest part of the chest' },
  { id: 'arms', label: 'Arms', icon: 'arm', hint: 'Flexed at the peak of the bicep' },
  { id: 'thighs', label: 'Thighs', icon: 'legs', hint: 'At the widest point of the thigh' },
  { id: 'hips', label: 'Hips', icon: 'abs', hint: 'At the widest point around the glutes' },
  { id: 'neck', label: 'Neck', icon: 'person', hint: 'Just below the larynx' },
  { id: 'shoulders', label: 'Shoulders', icon: 'dumbbell', hint: 'Across the widest shoulder line' },
  { id: 'calves', label: 'Calves', icon: 'legs', hint: 'At the widest calf peak' },
]

export const circUnitOf = S => (S?.circUnit === 'in' || S?.circUnit === 'cm' ? S.circUnit : S?.unit === 'lb' ? 'in' : 'cm')

export function toCirc(cm, unit) {
  if (unit !== 'in' || cm == null || cm === '' || !Number.isFinite(Number(cm))) return cm
  return Math.round((Number(cm) / CM_PER_IN) * 10) / 10
}

export function fromCirc(val, unit) {
  if (unit !== 'in' || val == null || val === '' || !Number.isFinite(Number(val))) return val
  return Math.round(Number(val) * CM_PER_IN * 10) / 10
}

/**
 * Calculate US Navy Body Fat % estimate.
 * waist, neck, hips, height should be passed in cm.
 * Returns body fat percentage rounded to 1 decimal, or null if inputs are invalid.
 */
export function calcNavyBodyFat({ gender = 'male', height, waist, neck, hips }) {
  const h = Number(height)
  const w = Number(waist)
  const n = Number(neck)
  const hp = Number(hips)
  if (!(h > 50 && w > 30 && n > 15)) return null

  if (gender === 'female') {
    if (!(hp > 30) || (w + hp - n) <= 0) return null
    const val = 495 / (1.29579 - 0.35004 * Math.log10(w + hp - n) + 0.22100 * Math.log10(h)) - 450
    return Math.max(3, Math.min(60, Math.round(val * 10) / 10))
  }

  // Male formula
  if ((w - n) <= 0) return null
  const val = 495 / (1.0324 - 0.19077 * Math.log10(w - n) + 0.15456 * Math.log10(h)) - 450
  return Math.max(3, Math.min(60, Math.round(val * 10) / 10))
}

/**
 * Calculate Lean Mass & Fat Mass from body weight and body fat %.
 */
export function calcLeanMass(weight, bodyFat) {
  const w = Number(weight)
  const bf = Number(bodyFat)
  if (!(w > 0) || !(bf >= 0 && bf <= 100)) return null
  const fat = Math.round(w * (bf / 100) * 10) / 10
  const lean = Math.round((w - fat) * 10) / 10
  return { lean, fat }
}

/**
 * Returns latest measurement entry or null.
 */
export function latestMeasurement(st) {
  const list = Array.isArray(st?.measurements) ? st.measurements : []
  if (!list.length) return null
  return list[list.length - 1]
}

/**
 * Finds measurement entry for a specific ISO day.
 */
export function getMeasurementForDay(st, iso) {
  const list = Array.isArray(st?.measurements) ? st.measurements : []
  return list.find(m => m.d === iso) || null
}

/**
 * Add or update a measurement record for an ISO day.
 * Returns new array sorted by date.
 */
export function upsertMeasurement(list, iso, data) {
  const arr = Array.isArray(list) ? list.slice() : []
  const idx = arr.findIndex(m => m.d === iso)
  const entry = {
    d: iso,
    t: Date.now(),
    ...(idx >= 0 ? arr[idx] : {}),
    ...data,
  }
  // Drop undefined/null/empty fields
  Object.keys(entry).forEach(k => {
    if (entry[k] === undefined || entry[k] === null || entry[k] === '') {
      delete entry[k]
    }
  })
  if (idx >= 0) {
    arr[idx] = entry
  } else {
    arr.push(entry)
  }
  arr.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0))
  return arr
}

/**
 * Remove a measurement record for an ISO day.
 */
export function removeMeasurement(list, iso) {
  if (!Array.isArray(list)) return []
  return list.filter(m => m.d !== iso)
}

/**
 * Get LineChart points for a given metric key ('fat', 'waist', 'arms', etc.).
 */
export function getMetricChartPoints(st, key, unit) {
  const list = Array.isArray(st?.measurements) ? st.measurements : []
  const points = []
  for (const m of list) {
    if (m[key] != null && Number(m[key]) > 0) {
      let val = Number(m[key])
      if (key !== 'fat' && unit === 'in') {
        val = toCirc(val, 'in')
      }
      points.push({
        t: new Date(m.d + 'T12:00:00').getTime(),
        y: Math.round(val * 10) / 10,
        d: m.d,
      })
    }
  }
  return points
}
