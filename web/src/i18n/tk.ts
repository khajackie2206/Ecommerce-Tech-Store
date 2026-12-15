// Marks a text that is translated later, where t() cannot run yet
// (a constant outside a component). Returns the text unchanged; render it with t(LABEL).
// `npm run i18n:check` finds these keys just like t('...') calls.
// In its own file, with no imports: code that only needs tk (Zod schemas) can be
// imported in tests without starting i18next (which needs the browser's localStorage).
export const tk = (key: string) => key
