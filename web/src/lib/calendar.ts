import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  eachDayOfInterval,
  isBefore,
  set,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { enUS, vi, type Locale } from 'date-fns/locale'
import type { Language } from '../i18n/index.ts'

// Weeks start on Monday, like calendars in Vietnam (date-fns counts 0 = Sunday)
export const WEEK_STARTS_ON = 1

// date-fns locale + the weekday header style that reads best in each language:
// "T2 T3 ... CN" in Vietnamese, "Mo Tu ... Su" in English
export const DATE_LOCALES: Record<Language, { locale: Locale; weekday: string }> = {
  vi: { locale: vi, weekday: 'EEEEE' },
  en: { locale: enUS, weekday: 'EEEEEE' },
}

// The days shown for `month`: always 6 rows x 7 days, Monday first, so the calendar
// keeps the same height in every month. Days of the previous / next month fill the
// gaps (the picker shows them greyed out).
export function monthGrid(month: Date): Date[][] {
  const first = startOfWeek(startOfMonth(month), { weekStartsOn: WEEK_STARTS_ON })
  const days = eachDayOfInterval({ start: first, end: addDays(first, 6 * 7 - 1) })
  return Array.from({ length: 6 }, (_, week) => days.slice(week * 7, week * 7 + 7))
}

// Keyboard navigation inside the day grid (WAI-ARIA date picker pattern).
// Returns the day that should get the focus, or null for any other key.
export function dayAfterKey(day: Date, key: string, shiftKey = false): Date | null {
  switch (key) {
    case 'ArrowLeft':
      return addDays(day, -1)
    case 'ArrowRight':
      return addDays(day, 1)
    case 'ArrowUp':
      return addWeeks(day, -1)
    case 'ArrowDown':
      return addWeeks(day, 1)
    case 'Home': // first day of the week
      return startOfWeek(day, { weekStartsOn: WEEK_STARTS_ON })
    case 'End': // last day of the week
      return addDays(startOfWeek(day, { weekStartsOn: WEEK_STARTS_ON }), 6)
    // addMonths keeps the day number when it can: 31/01 + 1 month = 28/02
    case 'PageUp':
      return shiftKey ? addYears(day, -1) : addMonths(day, -1)
    case 'PageDown':
      return shiftKey ? addYears(day, 1) : addMonths(day, 1)
    default:
      return null
  }
}

// Before minDate, compared by day only (the time of day does not matter)
export function isBeforeDay(day: Date, minDate: Date | undefined): boolean {
  return minDate !== undefined && isBefore(startOfDay(day), startOfDay(minDate))
}

// The same day at "HH:mm" (from an <input type="time">)
export function withTime(day: Date, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number)
  return set(day, { hours, minutes, seconds: 0, milliseconds: 0 })
}
