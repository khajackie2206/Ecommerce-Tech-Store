// Runs every migration that has not run yet on this database.
//
//   npm run db:migrate                        (repo root, local database)
//   node dist/database/migrate.js             (Docker: before the API starts)
//   node dist/database/migrate.js --vercel    (Vercel build: production only)
//
// A failing migration exits with code 1. On Vercel that fails the build, so the
// new code is never deployed without the tables it needs: the previous
// deployment keeps serving.
import { decideMigrate } from './migrate-decision.js';

const decision = decideMigrate(process.env, process.argv.includes('--vercel'));

if (!decision.run) {
  console.log(`[migrate] Skipped: ${decision.reason}`);
} else {
  // Imported only now: loading it reads .env and checks the DB_* values,
  // which a skipped preview build doesn't need
  const { dataSource } = await import('./data-source.js');
  try {
    await dataSource.initialize();
    const done = await dataSource.runMigrations();
    if (done.length === 0) {
      console.log('[migrate] Database is up to date, nothing to run');
    } else {
      for (const migration of done) {
        console.log(`[migrate] Ran ${migration.name}`);
      }
    }
  } catch (error) {
    console.error('[migrate] Failed:', error);
    process.exitCode = 1;
  } finally {
    if (dataSource.isInitialized) await dataSource.destroy();
  }
}
