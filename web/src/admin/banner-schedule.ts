import { formatDistance, type Locale } from 'date-fns'
import { tk } from '../i18n/tk.ts'
import type { Banner } from '../lib/types.ts'

// Pure functions about a banner's time window (no API, no React): easy to unit test.
// `now` is a parameter so tests can freeze time.

type Schedule = Pick<Banner, 'isActive' | 'startsAt' | 'endsAt'>

// Where a banner stands right now, for the badge in the list
export type BannerState = 'live' | 'hidden' | 'scheduled' | 'expired'

export function bannerState(banner: Schedule, now = Date.now()): BannerState {
  if (!banner.isActive) return 'hidden'
  if (banner.startsAt && new Date(banner.startsAt).getTime() > now) return 'scheduled'
  if (banner.endsAt && new Date(banner.endsAt).getTime() <= now) return 'expired'
  return 'live'
}

// "Bắt đầu sau 2 ngày" / "Kết thúc sau 5 giờ" / "Đã kết thúc 3 giờ trước", or null when
// the banner has no date limit. Returns a translation key + the distance, so the list
// renders it with t(key, { time }).
// formatDistance(date, now) is formatDistanceToNow(date) with a fixed "now".
export function bannerTiming(
  banner: Schedule,
  locale: Locale,
  now = Date.now(),
): { key: string; time: string } | null {
  const distance = (iso: string) => formatDistance(new Date(iso), now, { locale })
  const startsAt = banner.startsAt ? new Date(banner.startsAt).getTime() : null
  const endsAt = banner.endsAt ? new Date(banner.endsAt).getTime() : null

  if (startsAt !== null && startsAt > now) return { key: tk('Bắt đầu sau {{time}}'), time: distance(banner.startsAt!) }
  if (endsAt !== null && endsAt <= now) return { key: tk('Đã kết thúc {{time}} trước'), time: distance(banner.endsAt!) }
  if (endsAt !== null) return { key: tk('Kết thúc sau {{time}}'), time: distance(banner.endsAt!) }
  return null
}
