import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

// At most CHAT_RATE_LIMIT chat messages per visitor per minute (default 20):
// every message may cost a paid Claude API call.
//
// Written here instead of using @nestjs/throttler: that package is CommonJS and
// require()s the ESM-only @nestjs/common, which Vercel's runtime refuses
// (ERR_REQUIRE_ESM), so the whole API failed to start there.
//
// Counts live in memory, like the throttler's default storage: each server
// instance counts on its own, and a restart starts from zero.

const WINDOW_MS = 60_000;
// Forget finished windows once this many visitors are tracked, so memory stays small
const PRUNE_AT = 10_000;

// Behind nginx (Docker), every request comes from nginx's address: the real visitor
// is in X-Real-IP, which nginx overwrites, so a visitor cannot fake it.
// The header is only trusted when the request comes from a private network (nginx).
const PRIVATE_IP =
  /^(::ffff:)?(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|^::1$/;

export function visitorIp(request: Request, onVercel = false): string {
  const ip = request.ip ?? '';
  const realIp = request.headers['x-real-ip'];
  const header = typeof realIp === 'string' ? realIp : undefined;
  // On Vercel every request arrives through Vercel's own proxy, which sets X-Real-IP
  if (header && (onVercel || PRIVATE_IP.test(ip))) return header;
  return ip;
}

@Injectable()
export class ChatRateLimitGuard implements CanActivate {
  private readonly limit: number;
  private readonly onVercel: boolean;
  // visitor -> { count, window start }
  private readonly hits = new Map<string, { count: number; since: number }>();

  constructor(@Inject(ConfigService) config: ConfigService) {
    this.limit = Number(config.get('CHAT_RATE_LIMIT', 20));
    this.onVercel = Boolean(config.get('VERCEL'));
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const visitor = visitorIp(request, this.onVercel);
    const now = Date.now();

    if (this.hits.size >= PRUNE_AT) this.prune(now);

    const entry = this.hits.get(visitor);
    if (!entry || now - entry.since >= WINDOW_MS) {
      this.hits.set(visitor, { count: 1, since: now });
      return true;
    }
    entry.count += 1;
    if (entry.count > this.limit) {
      throw new HttpException(
        'Bạn nhắn hơi nhanh, đợi một chút rồi thử lại nhé',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }

  private prune(now: number): void {
    for (const [visitor, entry] of this.hits) {
      if (now - entry.since >= WINDOW_MS) this.hits.delete(visitor);
    }
  }
}
