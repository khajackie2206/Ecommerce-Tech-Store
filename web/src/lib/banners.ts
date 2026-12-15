import type { Language } from '../i18n/index.ts'
import type { Banner } from './types.ts'

type BannerTexts = Pick<Banner, 'title' | 'titleEn' | 'subtitle' | 'subtitleEn' | 'buttonText' | 'buttonTextEn'>

// The banner's texts in the page language. English falls back to Vietnamese when empty.
// Takes only the texts, so the admin form can preview what is being typed.
export function bannerText(banner: BannerTexts, language: Language) {
  const en = language === 'en'
  return {
    title: (en && banner.titleEn) || banner.title,
    subtitle: (en && banner.subtitleEn) || banner.subtitle,
    buttonText: (en && banner.buttonTextEn) || banner.buttonText,
  }
}

// A link inside the shop ("/san-pham?...") is opened with the router, others in a new tab
export function isInternalLink(url: string): boolean {
  return url.startsWith('/')
}
