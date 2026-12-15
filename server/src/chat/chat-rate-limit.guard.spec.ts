import { HttpException, type ExecutionContext } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { ChatRateLimitGuard, visitorIp } from './chat-rate-limit.guard.js';

function configWith(values: Record<string, string>): ConfigService {
  return {
    get: (key: string, fallback?: unknown) => values[key] ?? fallback,
  } as unknown as ConfigService;
}

function contextFor(ip: string, headers: Record<string, string> = {}) {
  const request = { ip, headers };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('ChatRateLimitGuard', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('lets CHAT_RATE_LIMIT messages through, then answers 429 with the shop message', () => {
    const guard = new ChatRateLimitGuard(configWith({ CHAT_RATE_LIMIT: '3' }));
    for (let i = 0; i < 3; i++) {
      expect(guard.canActivate(contextFor('1.1.1.1'))).toBe(true);
    }

    let error: unknown;
    try {
      guard.canActivate(contextFor('1.1.1.1'));
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(429);
    expect((error as HttpException).message).toBe(
      'Bạn nhắn hơi nhanh, đợi một chút rồi thử lại nhé',
    );
  });

  it('counts each visitor separately', () => {
    const guard = new ChatRateLimitGuard(configWith({ CHAT_RATE_LIMIT: '1' }));
    expect(guard.canActivate(contextFor('1.1.1.1'))).toBe(true);
    expect(guard.canActivate(contextFor('2.2.2.2'))).toBe(true);
    expect(() => guard.canActivate(contextFor('1.1.1.1'))).toThrow(HttpException);
  });

  it('starts a new window after a minute', () => {
    vi.useFakeTimers();
    const guard = new ChatRateLimitGuard(configWith({ CHAT_RATE_LIMIT: '1' }));
    expect(guard.canActivate(contextFor('1.1.1.1'))).toBe(true);
    expect(() => guard.canActivate(contextFor('1.1.1.1'))).toThrow(HttpException);

    vi.advanceTimersByTime(60_000);
    expect(guard.canActivate(contextFor('1.1.1.1'))).toBe(true);
  });

  it('defaults to 20 messages per minute', () => {
    const guard = new ChatRateLimitGuard(configWith({}));
    for (let i = 0; i < 20; i++) {
      expect(guard.canActivate(contextFor('1.1.1.1'))).toBe(true);
    }
    expect(() => guard.canActivate(contextFor('1.1.1.1'))).toThrow(HttpException);
  });
});

describe('visitorIp', () => {
  const request = (ip: string, realIp?: string) =>
    ({ ip, headers: realIp ? { 'x-real-ip': realIp } : {} }) as never;

  it('trusts X-Real-IP from a private network (nginx in Docker)', () => {
    expect(visitorIp(request('172.18.0.5', '203.0.113.7'))).toBe('203.0.113.7');
  });

  it('ignores X-Real-IP sent straight from the internet: it could be faked', () => {
    expect(visitorIp(request('198.51.100.9', '203.0.113.7'))).toBe('198.51.100.9');
  });

  it('trusts X-Real-IP on Vercel, where Vercel sets it', () => {
    expect(visitorIp(request('198.51.100.9', '203.0.113.7'), true)).toBe('203.0.113.7');
  });
});
