import { decideMigrate } from './migrate-decision.js';

describe('decideMigrate', () => {
  it('always runs outside Vercel (npm run db:migrate, Docker)', () => {
    expect(decideMigrate({}, false).run).toBe(true);
    // VERCEL_ENV does not matter without --vercel
    expect(decideMigrate({ VERCEL_ENV: 'preview' }, false).run).toBe(true);
  });

  it('runs for a Vercel production deployment', () => {
    expect(decideMigrate({ VERCEL_ENV: 'production' }, true)).toEqual({
      run: true,
      reason: 'Vercel production deployment',
    });
  });

  it('skips a Vercel preview deployment (pull requests)', () => {
    const decision = decideMigrate({ VERCEL_ENV: 'preview' }, true);
    expect(decision.run).toBe(false);
    expect(decision.reason).toContain('preview');
  });

  it('skips when VERCEL_ENV is missing, instead of guessing', () => {
    const decision = decideMigrate({ VERCEL: '1' }, true);
    expect(decision.run).toBe(false);
    expect(decision.reason).toContain('VERCEL_ENV is not set');
  });
});
