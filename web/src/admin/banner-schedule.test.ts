import { enUS, vi } from 'date-fns/locale'
import { bannerState, bannerTiming } from './banner-schedule.ts'

// Vitest globals (describe, it, expect): see vitest.config.ts
const now = new Date('2026-12-15T10:00:00Z').getTime()
const hours = (n: number) => new Date(now + n * 3_600_000).toISOString()
const banner = (startsAt: string | null, endsAt: string | null, isActive = true) => ({ isActive, startsAt, endsAt })

describe('bannerState', () => {
  it('follows the switch first, then the dates', () => {
    expect(bannerState(banner(null, null, false), now)).toBe('hidden')
    expect(bannerState(banner(hours(48), null), now)).toBe('scheduled')
    expect(bannerState(banner(null, hours(-3)), now)).toBe('expired')
    expect(bannerState(banner(hours(-1), hours(1)), now)).toBe('live')
  })
})

describe('bannerTiming', () => {
  it('says when a scheduled banner starts', () => {
    expect(bannerTiming(banner(hours(48), null), vi, now)).toEqual({ key: 'Bắt đầu sau {{time}}', time: '2 ngày' })
    expect(bannerTiming(banner(hours(48), null), enUS, now)).toEqual({ key: 'Bắt đầu sau {{time}}', time: '2 days' })
  })

  it('says how long ago an expired banner ended', () => {
    expect(bannerTiming(banner(null, hours(-3)), vi, now)).toEqual({
      key: 'Đã kết thúc {{time}} trước',
      time: 'khoảng 3 giờ',
    })
  })

  it('says when a running banner ends', () => {
    expect(bannerTiming(banner(hours(-1), hours(5 * 24)), vi, now)).toEqual({
      key: 'Kết thúc sau {{time}}',
      time: '5 ngày',
    })
  })

  it('has nothing to say without an end date once started', () => {
    expect(bannerTiming(banner(null, null), vi, now)).toBeNull()
    expect(bannerTiming(banner(hours(-1), null), vi, now)).toBeNull()
  })

  it('uses the dates even while the banner is switched off', () => {
    expect(bannerTiming(banner(hours(48), null, false), vi, now)?.key).toBe('Bắt đầu sau {{time}}')
  })
})
