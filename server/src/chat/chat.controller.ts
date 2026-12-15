import {
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { Public } from '../auth/decorators/public.decorator.js';
import type { JwtPayload } from '../auth/jwt-payload.js';
import { requestLang } from '../common/i18n/translate.js';
import { ChatRateLimitGuard } from './chat-rate-limit.guard.js';
import { ChatService } from './chat.service.js';
import type { ChatReply } from './chat.types.js';
import { ChatMessageDto } from './dto/chat-message.dto.js';

@ApiTags('chat')
@Controller('chat')
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly jwtService: JwtService,
  ) {}

  // Anyone can chat, logged in or not. A logged-in customer can also ask about their orders.
  // Rate limited per visitor: every message may cost a paid AI call.
  @Public()
  @UseGuards(ChatRateLimitGuard)
  @ApiOperation({
    summary:
      'Hỏi trợ lý TechStore (Claude nếu có ANTHROPIC_API_KEY, không thì bot kịch bản)',
  })
  @ApiTooManyRequestsResponse({
    description: 'Gửi quá nhiều tin nhắn trong 1 phút',
  })
  @Post()
  @HttpCode(200) // nothing is created: 200, not POST's default 201
  async send(
    @Body() dto: ChatMessageDto,
    @Req() request: Request,
  ): Promise<ChatReply> {
    return this.chatService.answer({
      message: dto.message,
      lang: dto.lang ?? requestLang(request),
      history: dto.history ?? [],
      userId: await this.optionalUserId(request),
    });
  }

  // The route is @Public, so AuthGuard does not read the token. Read it here:
  // a valid token = a logged-in customer, no token or a bad one = a guest (never an error).
  private async optionalUserId(request: Request): Promise<string | undefined> {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !token) return undefined;
    try {
      return (await this.jwtService.verifyAsync<JwtPayload>(token)).sub;
    } catch {
      return undefined;
    }
  }
}
