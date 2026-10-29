// Daily athletic readiness score and sleep tracking library.
//
// Readiness balances central nervous system / muscle fatigue against recovery drivers:
// 1. Sleep: duration relative to target (7-9h) and perceived sleep quality (1-5).
// 2. Training Fatigue: exponential decay model from lib/recovery.js (fatigueOf).
// 3. Hydration & Recovery Habits: recent daily consistency.
//
// Produces a 0..100 score:
//   85..100: Prime (High readiness, ready for heavy sets / PRs)
//   60..84:  Ready (Solid recovery, proceed with planned workout)
//   0..59:   Recovering (Accumulated fatigue or deficit, consider light/deload/rest)

import { fatigueOf } from './recovery.js'
import { getWaterForDay, getWaterTarget } from './lifestyle.js'

export const DEFAULT_SLEEP_TARGET = 8

export const QUALITY_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Average',
  4: 'Good',
  5: 'Excellent',
}

/**
 * Normalizes sleep entry for an ISO day.
 * Returns { duration: number, quality: number, rhr?: number, energy?: number } or null.
 */
export function getSleepForDay(st, iso) {
  const entry = st?.sleepLog?.[iso]
  if (!entry || !(Number(entry.duration) > 0)) return null
  return {
    duration: Number(entry.duration),
    quality: Math.max(1, Math.min(5, Number(entry.quality) || 3)),
    rhr: entry.rhr ? Number(entry.rhr) : null,
    energy: entry.energy ? Number(entry.energy) : null,
  }
}

/**
 * Updates sleep log with new entry.
 */
export function setSleepForDay(sleepLog, iso, data) {
  const next = { ...(sleepLog || {}) }
  if (!data || Number(data.duration) <= 0) {
    delete next[iso]
  } else {
    next[iso] = {
      duration: Math.round(Number(data.duration) * 10) / 10,
      quality: Math.max(1, Math.min(5, Math.round(Number(data.quality) || 3))),
      ...(data.rhr ? { rhr: Math.round(Number(data.rhr)) } : {}),
      ...(data.energy ? { energy: Math.max(1, Math.min(5, Math.round(Number(data.energy)))) } : {}),
    }
  }
  return next
}

/**
 * Computes sleep factor (0..100).
 * Based on duration ratio vs target, adjusted by quality multiplier.
 */
export function calcSleepScore(sleepEntry, targetHours = DEFAULT_SLEEP_TARGET) {
  if (!sleepEntry || !(sleepEntry.duration > 0)) return null
  const target = Math.max(5, Number(targetHours) || DEFAULT_SLEEP_TARGET)
  // Duration ratio capped at 1.15 so oversleeping beyond 10h doesn't infinitely inflate
  const durationRatio = Math.min(1.15, sleepEntry.duration / target)
  // Quality scale 1..5 mapped to 0.7 .. 1.1 multiplier
  const qualityMult = 0.7 + (sleepEntry.quality - 1) * 0.1
  const score = Math.round(Math.min(100, Math.max(20, durationRatio * 100 * qualityMult)))
  return score
}

/**
 * Computes average muscle fatigue level (0..1) across all muscle groups at the given time.
 */
export function calcAverageFatigue(workouts, now = Date.now()) {
  const fatigueMap = fatigueOf(workouts, now)
  const values = Object.values(fatigueMap)
  if (!values.length) return 0
  const avg = values.reduce((sum, v) => sum + v, 0) / values.length
  return Math.min(1, Math.max(0, avg))
}

/**
 * Computes overall daily athletic readiness score (0..100).
 */
export function calcReadinessScore({ sleepEntry, targetHours = DEFAULT_SLEEP_TARGET, workouts = [], st = null, now = Date.now() }) {
  // 1. Sleep contribution (45% weight)
  const sleepScore = calcSleepScore(sleepEntry, targetHours)
  // If no sleep is logged today, assume an average baseline 75
  const effectiveSleep = sleepScore != null ? sleepScore : 75

  // 2. Muscular & Systemic fatigue contribution (35% weight)
  // High fatigue (e.g. 0.8) means low recovery (score = 20)
  // Low fatigue (e.g. 0.1) means high recovery (score = 90)
  const avgFatigue = calcAverageFatigue(workouts, now)
  const fatigueRecoveryScore = Math.round((1 - avgFatigue) * 100)

  // 3. Hydration & lifestyle consistency (20% weight)
  let habitFactor = 80
  if (st) {
    const todayIso = new Date(now).toISOString().slice(0, 10)
    const water = getWaterForDay(st, todayIso)
    const targetW = getWaterTarget(st)
    if (water >= targetW) habitFactor += 10
    else if (water < targetW * 0.4) habitFactor -= 10
  }

  // Energy feeling adjustment (-8 .. +8)
  let energyBonus = 0
  if (sleepEntry?.energy) {
    energyBonus = (sleepEntry.energy - 3) * 4
  }

  // Resting Heart Rate (RHR) adjustment (if recorded):
  // Baseline ~60 bpm. Lower RHR indicates superior parasympathetic recovery (+1..+5),
  // while elevated RHR indicates systemic fatigue or strain (-1..-8).
  let rhrBonus = 0
  if (sleepEntry?.rhr && Number(sleepEntry.rhr) > 30 && Number(sleepEntry.rhr) < 140) {
    const diff = Number(sleepEntry.rhr) - 60
    rhrBonus = Math.max(-8, Math.min(5, -Math.round(diff / 2)))
  }

  const raw = Math.round(
    (effectiveSleep * 0.45) +
    (fatigueRecoveryScore * 0.35) +
    (habitFactor * 0.20) +
    energyBonus +
    rhrBonus
  )

  return Math.max(15, Math.min(100, raw))
}

/**
 * Returns human label, color token, and athletic recommendation for a score.
 */
export function readinessStatus(score) {
  if (score >= 85) {
    return {
      state: 'prime',
      label: 'Prime',
      tone: 'var(--green)',
      bg: 'color-mix(in srgb, var(--green) 16%, transparent)',
      recommendation: 'Your nervous system and muscles are primed. Great day for heavy lifts, intensity, or PR attempts.',
    }
  }
  if (score >= 60) {
    return {
      state: 'ready',
      label: 'Ready',
      tone: 'var(--teal)',
      bg: 'color-mix(in srgb, var(--teal) 16%, transparent)',
      recommendation: 'Body is well-balanced and recovered. Train normally according to your routine.',
    }
  }
  return {
    state: 'recovering',
    label: 'Recovering',
    tone: 'var(--orange)',
    bg: 'color-mix(in srgb, var(--orange) 16%, transparent)',
    recommendation: 'Elevated fatigue or insufficient sleep detected. Prioritize recovery, mobility, or a lighter deload session.',
  }
}

/**
 * Builds 7-day past sleep history points.
 */
export function recentSleepHistory(sleepLog, days = 7, target = DEFAULT_SLEEP_TARGET) {
  const result = []
  const now = new Date()
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const iso = d.toISOString().slice(0, 10)
    const entry = sleepLog?.[iso]
    result.push({
      d: iso,
      duration: entry?.duration ? Number(entry.duration) : 0,
      quality: entry?.quality || 0,
      target: Number(target) || DEFAULT_SLEEP_TARGET,
      met: entry?.duration ? Number(entry.duration) >= (Number(target) || DEFAULT_SLEEP_TARGET) : false,
    })
  }
  return result
}
