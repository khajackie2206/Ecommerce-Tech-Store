// Decides whether `migrate` should touch the database.
//
// Locally (npm run db:migrate) and in Docker it always runs.
// On Vercel the build step runs it with --vercel, and then it must run ONLY for a
// production deployment: Vercel also builds a preview of every pull request, and
// a preview must never change the production database before the PR is merged.
// If VERCEL_ENV is missing we cannot tell, so we skip: skipping is harmless
// (the next production build runs it), changing production by mistake is not.

export interface MigrateDecision {
  run: boolean;
  reason: string;
}

export function decideMigrate(
  env: Record<string, string | undefined>,
  vercelMode: boolean,
): MigrateDecision {
  if (!vercelMode) {
    return { run: true, reason: 'local run' };
  }

  const target = env.VERCEL_ENV;
  if (target === 'production') {
    return { run: true, reason: 'Vercel production deployment' };
  }

  return {
    run: false,
    reason: target
      ? `Vercel ${target} deployment (only production runs migrations)`
      : 'VERCEL_ENV is not set, so this may not be a production deployment',
  };
}
