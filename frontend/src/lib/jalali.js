import {
  toJalaali as jToJalaali,
  toGregorian as jToGregorian,
  jalaaliMonthLength,
  isLeapJalaaliYear,
  isValidJalaaliDate,
} from 'jalaali-js'

export const JALALI_MONTHS = [
  'Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar',
  'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand',
]

export const JALALI_MONTHS_FA = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
]

export const JALALI_DAYS_FA = [
  'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه',
]

export const JALALI_DAYS_FA_SHORT = [
  'ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش',
]

/**
 * Converts a Date object, timestamp, or ISO string (YYYY-MM-DD) into Jalali date: { jy, jm, jd }
 */
export function toJalaaliDate(val) {
  if (!val) return null
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}/.test(val)) {
    const [gy, gm, gd] = val.slice(0, 10).split('-').map(Number)
    return jToJalaali(gy, gm, gd)
  }
  const d = val instanceof Date ? val : new Date(val)
  if (Number.isNaN(d.getTime())) return null
  return jToJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate())
}

/**
 * Converts Jalali year, month (1-12), and day (1-31) into a Gregorian ISO string (YYYY-MM-DD)
 */
export function toGregorianIso(jy, jm, jd) {
  const { gy, gm, gd } = jToGregorian(jy, jm, jd)
  return gy + '-' + String(gm).padStart(2, '0') + '-' + String(gd).padStart(2, '0')
}

/**
 * Converts Jalali year, month (1-12), and day (1-31) into a local Date object at noon.
 */
export function toGregorianDate(jy, jm, jd) {
  const { gy, gm, gd } = jToGregorian(jy, jm, jd)
  return new Date(gy, gm - 1, gd, 12, 0, 0)
}

/**
 * Number of days in a given Jalali month (1-12) of a given Jalali year.
 */
export function daysInJalaliMonth(jy, jm) {
  return jalaaliMonthLength(jy, jm)
}

/**
 * Whether a given Jalali year is a leap year.
 */
export function isLeapJalaliYear(jy) {
  return isLeapJalaaliYear(jy)
}

/**
 * Validates whether a Jalali date is valid.
 */
export function isValidJalali(jy, jm, jd) {
  return isValidJalaaliDate(jy, jm, jd)
}

/**
 * Month name for Jalali month (1-12).
 */
export function jalaliMonthName(jm, lang = 'en') {
  const idx = Math.max(0, Math.min(11, jm - 1))
  return (lang === 'fa' || lang === 'ar') ? JALALI_MONTHS_FA[idx] : JALALI_MONTHS[idx]
}

/**
 * Formats a Gregorian ISO date string into a Jalali date string.
 *
 * Examples:
 * fmtJalali('2026-10-08', false, false) => '16 Mehr'
 * fmtJalali('2026-10-08', true, false) => 'Thu, 16 Mehr'
 * fmtJalali('2026-10-08', false, true) => '16 Mehr 1405'
 * fmtJalali('2026-10-08', true, true) => 'Thu, 16 Mehr 1405'
 */
export function fmtJalali(iso, long = false, withYear = false, { lang = 'en', dateLocaleStr = 'en-GB' } = {}) {
  const d = new Date(iso + 'T12:00:00')
  if (Number.isNaN(d.getTime())) return iso
  const j = toJalaaliDate(d)
  if (!j) return iso

  const isFa = lang === 'fa' || lang === 'ar'
  const month = jalaliMonthName(j.jm, lang)
  const weekday = isFa
    ? JALALI_DAYS_FA[d.getDay()]
    : d.toLocaleDateString(dateLocaleStr || 'en-GB', { weekday: 'short' })

  let text = `${j.jd} ${month}`
  if (withYear) text += ` ${j.jy}`
  if (long) text = isFa ? `${weekday}، ${text}` : `${weekday}, ${text}`
  return text
}
