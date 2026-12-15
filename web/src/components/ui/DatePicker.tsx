import { addMonths, format, isSameDay, isSameMonth, isToday, startOfDay, startOfMonth } from 'date-fns'
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { Popover } from 'radix-ui'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { Language } from '../../i18n/index.ts'
import { DATE_LOCALES, dayAfterKey, isBeforeDay, monthGrid } from '../../lib/calendar.ts'

type Props = {
  value: Date | null
  onChange: (day: Date) => void // the chosen day, at 00:00 local time
  minDate?: Date // days before it are shown but cannot be chosen
  placeholder?: string
  invalid?: boolean
  describedBy?: string // id of the error message under the field
}

// A month calendar in a Radix Popover, written by hand with date-fns.
// Keyboard (WAI-ARIA date picker pattern): arrows move by day / week, Home / End to the
// start / end of the week, PageUp / PageDown change month (with Shift: year),
// Enter or Space chooses, Esc closes and gives the focus back to the button.
export default function DatePicker({ value, onChange, minDate, placeholder, invalid, describedBy }: Props) {
  const { t, i18n } = useTranslation()
  const { locale, weekday } = DATE_LOCALES[i18n.language as Language] ?? DATE_LOCALES.vi
  const titleId = useId()
  const gridRef = useRef<HTMLTableElement>(null)
  const [open, setOpen] = useState(false)
  // The day that owns the keyboard focus. The month on screen is always its month.
  const [focusedDay, setFocusedDay] = useState(() => startDay(value, minDate))
  // Set by a key press: after the next render, move the real focus to focusedDay
  const moveFocus = useRef(false)

  // The button of focusedDay is the only one with tabIndex 0 ("roving tabindex")
  const focusCurrentDay = () => gridRef.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus()

  useEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    focusCurrentDay()
  })

  function handleOpenChange(next: boolean) {
    // Every time it opens, start from the chosen day (or today)
    if (next) setFocusedDay(startDay(value, minDate))
    setOpen(next)
  }

  function choose(day: Date) {
    if (isBeforeDay(day, minDate)) return
    onChange(startOfDay(day))
    setOpen(false)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTableElement>) {
    const next = dayAfterKey(focusedDay, event.key, event.shiftKey)
    if (!next) return // Enter / Space click the focused button; Tab and Esc work as usual
    event.preventDefault() // no page scrolling with the arrow keys
    moveFocus.current = true
    setFocusedDay(next)
  }

  const weeks = monthGrid(focusedDay)
  // No "previous month" button when that whole month is before minDate
  const atMinMonth = minDate !== undefined && startOfMonth(focusedDay) <= startOfMonth(minDate)

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-sm outline-none focus-visible:border-brand-600 aria-invalid:border-red-500"
        >
          <span className={value ? '' : 'text-slate-400'}>
            {value ? format(value, 'P', { locale }) : (placeholder ?? t('Chọn ngày'))}
          </span>
          <CalendarIcon className="size-4 shrink-0 text-slate-500" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          aria-label={t('Chọn ngày')}
          // Radix would focus the first button (previous month): focus the day instead
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            focusCurrentDay()
          }}
          className="z-50 rounded-xl border border-slate-200 bg-white p-3 shadow-lg"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setFocusedDay(addMonths(focusedDay, -1))}
              disabled={atMinMonth}
              aria-label={t('Tháng trước')}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
            >
              <ChevronLeftIcon className="size-4" />
            </button>
            {/* aria-live: a screen reader announces the new month after a change */}
            <p id={titleId} aria-live="polite" className="text-sm font-semibold capitalize">
              {format(focusedDay, 'LLLL yyyy', { locale })}
            </p>
            <button
              type="button"
              onClick={() => setFocusedDay(addMonths(focusedDay, 1))}
              aria-label={t('Tháng sau')}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <ChevronRightIcon className="size-4" />
            </button>
          </div>

          <table ref={gridRef} role="grid" aria-labelledby={titleId} onKeyDown={handleKeyDown} className="border-collapse">
            <thead>
              <tr>
                {weeks[0].map((day) => (
                  // abbr: the full name ("Thứ Hai") is what a screen reader says
                  <th
                    key={day.getDay()}
                    scope="col"
                    abbr={format(day, 'EEEE', { locale })}
                    className="size-9 text-xs font-medium text-slate-500"
                  >
                    {format(day, weekday, { locale })}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((week) => (
                <tr key={week[0].getTime()}>
                  {week.map((day) => {
                    const selected = value !== null && isSameDay(day, value)
                    const disabled = isBeforeDay(day, minDate)
                    return (
                      <td key={day.getTime()} aria-selected={selected} className="p-0">
                        <button
                          type="button"
                          tabIndex={isSameDay(day, focusedDay) ? 0 : -1}
                          onClick={() => choose(day)}
                          // aria-disabled instead of disabled: the arrow keys can still
                          // reach the day (a disabled button cannot take the focus)
                          aria-disabled={disabled || undefined}
                          aria-current={isToday(day) ? 'date' : undefined}
                          // "Thứ Hai, ngày 21 tháng 12 năm 2026" / "Monday, December 21st, 2026"
                          aria-label={format(day, 'PPPP', { locale })}
                          className={dayClass({
                            selected,
                            disabled,
                            today: isToday(day),
                            outside: !isSameMonth(day, focusedDay),
                          })}
                        >
                          {format(day, 'd')}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

// Where the focus starts: the chosen day, otherwise today (but not before minDate)
function startDay(value: Date | null, minDate: Date | undefined): Date {
  if (value) return startOfDay(value)
  const today = startOfDay(new Date())
  return minDate && isBeforeDay(today, minDate) ? startOfDay(minDate) : today
}

function dayClass(state: { selected: boolean; disabled: boolean; today: boolean; outside: boolean }): string {
  const base =
    'size-9 rounded-lg text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-1'
  if (state.selected) return `${base} bg-brand-600 font-semibold text-white`
  if (state.disabled) return `${base} cursor-not-allowed text-slate-300 line-through`
  const color = state.outside ? 'text-slate-400' : 'text-slate-800'
  const today = state.today ? 'font-bold text-brand-600 ring-1 ring-brand-600' : ''
  return `${base} ${color} ${today} hover:bg-slate-100`
}
