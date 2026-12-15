import { format } from 'date-fns'
import { XIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { withTime } from '../../lib/calendar.ts'
import DatePicker from './DatePicker.tsx'

type Props = {
  value: Date | null // null = no date
  onChange: (value: Date | null) => void
  labelledBy: string // id of the visible label of the field
  defaultTime: string // time given to a newly picked day, e.g. "00:00" or "23:59"
  minDate?: Date
  invalid?: boolean
  describedBy?: string
}

// Day (DatePicker) + time (<input type="time">) + a clear button, as one value.
// Built to sit inside a React Hook Form <Controller>: value / onChange in, Date out.
export default function DateTimeField({ value, onChange, labelledBy, defaultTime, minDate, invalid, describedBy }: Props) {
  const { t } = useTranslation()
  const time = value ? format(value, 'HH:mm') : ''

  return (
    // role="group": the label above names the date, the time and the clear button together
    <div role="group" aria-labelledby={labelledBy} className="mt-1 flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <DatePicker
          value={value}
          // Keep the time already chosen when only the day changes
          onChange={(day) => onChange(withTime(day, time || defaultTime))}
          minDate={minDate}
          invalid={invalid}
          describedBy={describedBy}
        />
      </div>
      <input
        type="time"
        aria-label={t('Giờ')}
        value={time}
        disabled={!value}
        // An emptied time input sends "": keep the old time instead of an invalid date
        onChange={(event) => value && event.target.value && onChange(withTime(value, event.target.value))}
        className="w-28 rounded-lg border border-slate-300 px-2 py-2 text-sm outline-none focus:border-brand-600 disabled:bg-slate-50 disabled:text-slate-400"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label={t('Xoá ngày')}
          title={t('Xoá ngày')}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <XIcon className="size-4" />
        </button>
      )}
    </div>
  )
}
