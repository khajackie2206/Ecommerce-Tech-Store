import { defineConfig } from 'vitest/config'

// Unit tests of plain functions (Zod schemas...): no browser, no React plugin needed.
//
// globals: true -> describe / it / expect are global, like in server/. Test files must NOT
// `import { describe } from 'vitest'`: on Windows, when npm starts vitest from a path with a
// lower-case drive letter (c:\...), that import loads a second copy of vitest and every
// test fails with "Cannot read properties of undefined (reading 'config')".
export default defineConfig({
  test: {
    globals: true,
    include: ['src/**/*.test.ts'],
  },
})
