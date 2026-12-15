import type { ComponentType } from 'react'
import { useTranslation } from 'react-i18next'
import { tk } from '../i18n/index.ts'
import { useShopSettings } from '../lib/queries.ts'
import type { ShopSettings } from '../lib/types.ts'
import { FacebookIcon, MessengerIcon, ZaloIcon } from './BrandIcons.tsx'

// The shop's chat apps, in display order. The links come from the admin page "Cài đặt";
// a link left empty there is simply not shown.
const APPS: {
  key: keyof ShopSettings
  label: string
  name: string // the app's own name, short enough for the chat window
  icon: ComponentType<{ className?: string }>
  color: string // brand color of the app, for the round buttons in the chat window
}[] = [
  { key: 'messengerUrl', label: tk('Chat qua Messenger'), name: 'Messenger', icon: MessengerIcon, color: 'bg-[#0866ff]' },
  { key: 'zaloUrl', label: tk('Chat qua Zalo'), name: 'Zalo', icon: ZaloIcon, color: 'bg-[#0068ff]' },
  { key: 'facebookUrl', label: tk('Fanpage Facebook'), name: 'Facebook', icon: FacebookIcon, color: 'bg-[#1877f2]' },
]

// Links to the shop's Messenger / Zalo / Facebook, opened in a new tab.
// "chat": a row of pills under the chat window header. "footer": a list in the footer.
export default function SocialLinks({ variant }: { variant: 'chat' | 'footer' }) {
  const { t } = useTranslation()
  const { data: settings } = useShopSettings()
  const apps = APPS.filter((app) => settings?.[app.key])
  if (!settings || apps.length === 0) return null

  if (variant === 'footer') {
    return (
      <>
        {apps.map(({ key, label, icon: AppIcon }) => (
          <li key={key}>
            <a
              href={settings[key]}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 hover:text-brand-400"
            >
              <AppIcon className="size-4 text-brand-400" /> {t(label)}
            </a>
          </li>
        ))}
      </>
    )
  }

  // The chat window only offers chats, not the Facebook page
  const chats = apps.filter(({ key }) => key !== 'facebookUrl')
  if (chats.length === 0) return null
  return (
    <div className="flex items-center gap-2 border-b border-slate-100 bg-white px-3 py-2 text-xs">
      <span className="shrink-0 text-slate-500">{t('Gặp nhân viên:')}</span>
      {chats.map(({ key, label, name, icon: AppIcon, color }) => (
        <a
          key={key}
          href={settings[key]}
          target="_blank"
          rel="noopener noreferrer"
          title={t(label)}
          aria-label={t(label)}
          className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 font-medium text-white hover:opacity-90 ${color}`}
        >
          <AppIcon className="size-3.5" />
          {name}
        </a>
      ))}
    </div>
  )
}
