import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import admin from './en/admin.json'
import common from './en/common.json'
import shop from './en/shop.json'

// How translations work in this app
// - The key IS the Vietnamese text: t('Giỏ hàng'). Vietnamese needs no dictionary at all:
//   a key missing from the dictionary is shown as is.
// - English lives in en/*.json: { "Giỏ hàng": "Cart" }. One file per area of the app,
//   merged here. `npm run i18n:check` lists keys missing from them.
// - Values inside a text: t('Còn {{n}} sản phẩm', { n: 3 }). Never name a value "count":
//   i18next would look for plural keys ("..._one", "..._other") that we do not write.
// - Same Vietnamese word, two English words: t('Xoá', { context: 'cart' }) reads "Xoá_cart"
//   from the dictionary, and falls back to "Xoá" when there is no such entry.
// - Product names, descriptions and other data typed by admins are not translated.

export const LANGUAGES = ['vi', 'en'] as const
export type Language = (typeof LANGUAGES)[number]

// Remembered between visits
const LANGUAGE_KEY = 'techstore_lang'

function savedLanguage(): Language {
  return localStorage.getItem(LANGUAGE_KEY) === 'en' ? 'en' : 'vi'
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: { ...common, ...shop, ...admin } } },
  lng: savedLanguage(),
  fallbackLng: false, // missing English text -> show the Vietnamese key, never an empty string
  // Keys are whole sentences: "." and ":" inside them are not separators
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false }, // React already escapes everything it renders
})

// <html lang="vi|en">: screen readers and the browser's spell check use it
document.documentElement.lang = i18n.language
i18n.on('languageChanged', (language) => {
  localStorage.setItem(LANGUAGE_KEY, language)
  document.documentElement.lang = language
})

// The language in use right now, for code outside components (api.ts, format.ts)
export function currentLanguage(): Language {
  return i18n.language === 'en' ? 'en' : 'vi'
}

// tk('...'): see tk.ts
export { tk } from './tk.ts'

export default i18n
