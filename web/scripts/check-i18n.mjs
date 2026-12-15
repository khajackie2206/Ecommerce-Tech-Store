// Checks the translations. Run: npm run i18n:check (inside web/)
//
// 1. Every key used in the code - t('...'), i18n.t('...'), tk('...') - must have an English
//    text in src/i18n/en/*.json.
// 2. Vietnamese text left in the code outside those calls is listed: it was probably
//    forgotten and would stay Vietnamese on the English page.
// 3. Keys in the JSON files that no code uses any more are listed (warning only).
//
// Exit code 1 when 1. or 2. finds something, so it can run in CI.
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SRC = join(ROOT, 'src')
const DICT_DIR = join(SRC, 'i18n', 'en')

// Letters only Vietnamese uses (plus đ): enough to spot Vietnamese text
const VIETNAMESE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i

// t('...'), i18n.t("..."), tk(`...`) with a literal first argument
const KEY_CALL = /\b(?:i18n\.t|t|tk)\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g

// Lines allowed to keep Vietnamese (a line ending with an "i18n-ignore" comment is also skipped),
// e.g. the language names in the switcher
// and the accent removal in lib/slug.ts
const ALLOW = [/Tiếng Việt/, /Ngôn ngữ/, /\.replace\(\/[đĐ]\/g/]

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return entry.name === 'i18n' && dir === SRC ? [] : sourceFiles(path)
    // Tests are skipped: they hold Vietnamese sample data on purpose
    return /\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : []
  })
}

// Blank out comments but keep line numbers: /* ... */, {/* ... */} and // ... (not inside strings)
function stripComments(code) {
  let out = ''
  let i = 0
  let quote = null
  while (i < code.length) {
    const ch = code[i]
    const next = code[i + 1]
    if (quote) {
      out += ch
      if (ch === '\\') {
        out += next ?? ''
        i += 2
        continue
      }
      if (ch === quote) quote = null
      i++
      continue
    }
    if (ch === '/' && next === '*') {
      const end = code.indexOf('*/', i + 2)
      const stop = end === -1 ? code.length : end + 2
      out += code.slice(i, stop).replace(/[^\n]/g, ' ')
      i = stop
      continue
    }
    if (ch === '/' && next === '/') {
      const end = code.indexOf('\n', i)
      const stop = end === -1 ? code.length : end
      out += ' '.repeat(stop - i)
      i = stop
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') quote = ch
    out += ch
    i++
  }
  return out
}

const dictionary = {}
for (const file of readdirSync(DICT_DIR).filter((name) => name.endsWith('.json'))) {
  Object.assign(dictionary, JSON.parse(readFileSync(join(DICT_DIR, file), 'utf8')))
}

const used = new Set()
const missing = []
const leftovers = []
const dynamic = []

for (const file of sourceFiles(SRC)) {
  const name = relative(ROOT, file).replaceAll('\\', '/')
  const source = readFileSync(file, 'utf8')
  const ignored = new Set(
    source.split('\n').flatMap((line, index) => (line.includes('i18n-ignore') ? [index] : [])),
  )
  const code = stripComments(source)
  // Remove every translated literal, then look for Vietnamese still in the code
  const rest = code.replace(KEY_CALL, (call, quote, key) => {
    const line = code.slice(0, code.indexOf(call)).split('\n').length
    if (quote === '`' && key.includes('${')) dynamic.push(`${name}:${line}  ${call}`)
    used.add(key)
    if (!(key in dictionary)) missing.push(`${name}:${line}  ${key}`)
    return call.replace(/[^\n]/g, ' ')
  })
  rest.split('\n').forEach((line, index) => {
    if (VIETNAMESE.test(line) && !ignored.has(index) && !ALLOW.some((pattern) => pattern.test(line))) {
      leftovers.push(`${name}:${index + 1}  ${line.trim()}`)
    }
  })
}

// "Xoá_cart" is used through t('Xoá', { context: 'cart' })
const unused = Object.keys(dictionary).filter(
  (key) => !used.has(key) && !used.has(key.replace(/_[a-z]+$/, '')),
)

function report(title, lines) {
  if (lines.length === 0) return
  console.log(`\n${title} (${lines.length}):`)
  for (const line of lines) console.log(`  ${line}`)
}
report('Missing English text', [...new Set(missing)])
report('Vietnamese text outside t()/tk()', leftovers)
report('Keys built with ${...} (cannot be checked, use {{value}} instead)', dynamic)
report('Unused keys in en/*.json (warning)', unused)

const failed = missing.length + leftovers.length + dynamic.length > 0
console.log(failed ? '\ni18n check failed' : `\ni18n check OK: ${used.size} keys`)
process.exit(failed ? 1 : 0)
