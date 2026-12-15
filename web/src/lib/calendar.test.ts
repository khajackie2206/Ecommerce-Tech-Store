import { format } from 'date-fns'
import { dayAfterKey, isBeforeDay, monthGrid, withTime } from './calendar.ts'

// Vitest globals (describe, it, expect): see vitest.config.ts
const ymd = (day: Date) => format(day, 'yyyy-MM-dd')
// new Date(2027, 1, 1) = 1 February 2027 (months count from 0)
const day = (year: number, month: number, date: number) => new Date(year, month - 1, date)

describe('monthGrid', () => {
  it('always has 6 rows of 7 days, each row starting on Monday', () => {
    for (const month of [day(2027, 2, 1), day(2026, 11, 1), day(2026, 12, 1)]) {
      const grid = monthGrid(month)
      expect(grid).toHaveLength(6)
      for (const week of grid) {
        expect(week).toHaveLength(7)
        expect(format(week[0], 'EEEE')).toBe('Monday')
      }
    }
  })

  it('February 2027: 28 days starting on Monday fill exactly the first 4 rows', () => {
    const grid = monthGrid(day(2027, 2, 15))
    expect(ymd(grid[0][0])).toBe('2027-02-01')
    expect(ymd(grid[3][6])).toBe('2027-02-28')
    // The last 2 rows are March
    expect(ymd(grid[4][0])).toBe('2027-03-01')
    expect(ymd(grid[5][6])).toBe('2027-03-14')
  })

  it('a month starting on Sunday puts its first day at the end of the first row', () => {
    // 1 November 2026 is a Sunday: the row starts with Monday 26 October
    const grid = monthGrid(day(2026, 11, 1))
    expect(ymd(grid[0][0])).toBe('2026-10-26')
    expect(ymd(grid[0][6])).toBe('2026-11-01')
  })

  it('a month spread over 6 weeks fits completely', () => {
    // November 2026 needs every row: its 30th is the Monday of the 6th row
    const grid = monthGrid(day(2026, 11, 20))
    expect(ymd(grid[5][0])).toBe('2026-11-30')
    expect(ymd(grid[5][6])).toBe('2026-12-06')
  })
})

describe('dayAfterKey', () => {
  const monday = day(2026, 12, 21)

  it('moves by a day with left/right and by a week with up/down', () => {
    expect(ymd(dayAfterKey(monday, 'ArrowLeft')!)).toBe('2026-12-20')
    expect(ymd(dayAfterKey(monday, 'ArrowRight')!)).toBe('2026-12-22')
    expect(ymd(dayAfterKey(monday, 'ArrowUp')!)).toBe('2026-12-14')
    expect(ymd(dayAfterKey(monday, 'ArrowDown')!)).toBe('2026-12-28')
  })

  it('crosses into the next month and year', () => {
    expect(ymd(dayAfterKey(day(2026, 12, 31), 'ArrowRight')!)).toBe('2027-01-01')
  })

  it('jumps to the start / end of the week with Home / End', () => {
    const thursday = day(2026, 12, 24)
    expect(ymd(dayAfterKey(thursday, 'Home')!)).toBe('2026-12-21')
    expect(ymd(dayAfterKey(thursday, 'End')!)).toBe('2026-12-27')
  })

  it('changes month with PageUp / PageDown, and year with Shift', () => {
    // 31 January + 1 month: February has no 31st, so the last day of February
    expect(ymd(dayAfterKey(day(2027, 1, 31), 'PageDown')!)).toBe('2027-02-28')
    expect(ymd(dayAfterKey(monday, 'PageUp')!)).toBe('2026-11-21')
    expect(ymd(dayAfterKey(monday, 'PageDown', true)!)).toBe('2027-12-21')
  })

  it('ignores other keys', () => {
    expect(dayAfterKey(monday, 'a')).toBeNull()
    expect(dayAfterKey(monday, 'Enter')).toBeNull()
  })
})

describe('isBeforeDay / withTime', () => {
  it('compares days without their time', () => {
    const minDate = new Date(2026, 11, 21, 18, 0)
    expect(isBeforeDay(new Date(2026, 11, 21, 8, 0), minDate)).toBe(false)
    expect(isBeforeDay(day(2026, 12, 20), minDate)).toBe(true)
    expect(isBeforeDay(day(2026, 12, 20), undefined)).toBe(false)
  })

  it('sets the hours and minutes of a day', () => {
    expect(format(withTime(day(2026, 12, 21), '08:30'), 'yyyy-MM-dd HH:mm:ss')).toBe('2026-12-21 08:30:00')
  })
})
