import { Injectable, Logger } from '@nestjs/common';
import { ChatAiService, describeAiError } from './chat-ai.service.js';
import { ChatRulesService } from './chat-rules.service.js';
import type { ChatInput, ChatReply } from './chat.types.js';

// Chooses who answers: Claude when an API key is configured, the rule-based bot otherwise.
// When Claude fails (bad key, network, rate limit...), the customer still gets an answer
// from the rules: the chat never breaks because of the AI service.
@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly ai: ChatAiService,
    private readonly rules: ChatRulesService,
  ) {}

  async answer(input: ChatInput): Promise<ChatReply> {
    if (this.ai.enabled) {
      try {
        const reply = await this.ai.answer(input);
        // Claude does not know the shop's Messenger / Zalo links: add them as buttons
        const links = await this.rules.contactLinks(input);
        return links.length > 0
          ? { ...reply, links: [...(reply.links ?? []), ...links] }
          : reply;
      } catch (error) {
        this.logger.warn(
          `Claude could not answer, using the rules: ${describeAiError(error)}`,
        );
      }
    }
    return this.rules.answer(input);
  }
}
