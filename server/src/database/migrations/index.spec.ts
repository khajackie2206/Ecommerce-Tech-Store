import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { migrations } from './index.js';

// A migration file that is not in the list would silently never run.
describe('migrations list', () => {
  const files = readdirSync(fileURLToPath(new URL('.', import.meta.url)))
    .filter((file) => /^\d{13}-.+\.ts$/.test(file) && !file.endsWith('.spec.ts'))
    .sort();

  it('registers every migration file, oldest first', () => {
    // 1796860800000-Baseline.ts -> Baseline1796860800000 (TypeORM's class naming)
    const expected = files.map((file) => {
      const [, timestamp, name] = /^(\d{13})-(.+)\.ts$/.exec(file)!;
      return `${name}${timestamp}`;
    });
    expect(migrations.map((migration) => migration.name)).toEqual(expected);
  });
});
