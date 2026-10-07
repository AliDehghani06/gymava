import { describe, it, expect } from 'vitest'
import {
  toJalaaliDate,
  toGregorianIso,
  toGregorianDate,
  daysInJalaliMonth,
  isLeapJalaliYear,
  isValidJalali,
  jalaliMonthName,
  fmtJalali,
  JALALI_MONTHS,
  JALALI_MONTHS_FA,
} from './jalali.js'

describe('Jalali calendar conversions and helpers', () => {
  it('converts Gregorian ISO string to Jalali date accurately', () => {
    // 2026-10-08 is 16 Mehr 1405
    const j = toJalaaliDate('2026-10-08')
    expect(j).toEqual({ jy: 1405, jm: 7, jd: 16 })
  })

  it('converts Date object to Jalali date accurately', () => {
    const d = new Date('2026-03-21T12:00:00Z') // Norooz 1405
    const j = toJalaaliDate(d)
    expect(j.jy).toBe(1405)
    expect(j.jm).toBe(1)
    expect(j.jd).toBe(1)
  })

  it('round-trips between Jalali and Gregorian ISO accurately', () => {
    const originalIso = '2026-10-08'
    const j = toJalaaliDate(originalIso)
    const backToIso = toGregorianIso(j.jy, j.jm, j.jd)
    expect(backToIso).toBe(originalIso)
  })

  it('handles leap years correctly', () => {
    // 1403 is leap, 1404 is not
    expect(isLeapJalaliYear(1403)).toBe(true)
    expect(isLeapJalaliYear(1404)).toBe(false)
    expect(daysInJalaliMonth(1403, 12)).toBe(30)
    expect(daysInJalaliMonth(1404, 12)).toBe(29)

    // Months 1-6 always have 31 days
    for (let m = 1; m <= 6; m++) {
      expect(daysInJalaliMonth(1405, m)).toBe(31)
    }
    // Months 7-11 always have 30 days
    for (let m = 7; m <= 11; m++) {
      expect(daysInJalaliMonth(1405, m)).toBe(30)
    }
  })

  it('validates dates correctly', () => {
    expect(isValidJalali(1405, 1, 31)).toBe(true)
    expect(isValidJalali(1405, 7, 31)).toBe(false) // Mehr only has 30 days
    expect(isValidJalali(1404, 12, 30)).toBe(false) // 1404 is not leap
    expect(isValidJalali(1403, 12, 30)).toBe(true) // 1403 is leap
  })

  it('formats dates in English locale correctly', () => {
    expect(fmtJalali('2026-10-08', false, false, { lang: 'en' })).toBe('16 Mehr')
    expect(fmtJalali('2026-10-08', true, false, { lang: 'en' })).toBe('Thu, 16 Mehr')
    expect(fmtJalali('2026-10-08', false, true, { lang: 'en' })).toBe('16 Mehr 1405')
    expect(fmtJalali('2026-10-08', true, true, { lang: 'en' })).toBe('Thu, 16 Mehr 1405')
  })

  it('formats dates in Persian locale correctly', () => {
    expect(fmtJalali('2026-10-08', false, false, { lang: 'fa' })).toBe('16 مهر')
    expect(fmtJalali('2026-10-08', true, false, { lang: 'fa' })).toBe('پنجشنبه، 16 مهر')
    expect(fmtJalali('2026-10-08', false, true, { lang: 'fa' })).toBe('16 مهر 1405')
    expect(fmtJalali('2026-10-08', true, true, { lang: 'fa' })).toBe('پنجشنبه، 16 مهر 1405')
  })

  it('returns appropriate month names for both locales', () => {
    expect(jalaliMonthName(1, 'en')).toBe('Farvardin')
    expect(jalaliMonthName(1, 'fa')).toBe('فروردین')
    expect(jalaliMonthName(7, 'en')).toBe('Mehr')
    expect(jalaliMonthName(7, 'fa')).toBe('مهر')
    expect(jalaliMonthName(12, 'en')).toBe('Esfand')
    expect(jalaliMonthName(12, 'fa')).toBe('اسفند')
  })
})
