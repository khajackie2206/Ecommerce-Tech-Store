import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrdersModule } from '../orders/orders.module.js';
import { ProductsModule } from '../products/products.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import {
  CHAT_AI_CONFIG,
  ChatAiService,
  createChatAiConfig,
} from './chat-ai.service.js';
import { ChatCatalog } from './chat-catalog.js';
import { ChatRateLimitGuard } from './chat-rate-limit.guard.js';
import { ChatRulesService } from './chat-rules.service.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';

@Module({
  imports: [
    ProductsModule, // ProductsService
    OrdersModule, // OrdersService: a customer's own orders
    SettingsModule, // Messenger / Zalo links
  ],
  controllers: [ChatController],
  providers: [
    // At most CHAT_RATE_LIMIT messages per minute per visitor (default 20)
    ChatRateLimitGuard,
    // The Claude client, or null when there is no ANTHROPIC_API_KEY
    {
      provide: CHAT_AI_CONFIG,
      inject: [ConfigService],
      useFactory: createChatAiConfig,
    },
    ChatCatalog,
    ChatAiService,
    ChatRulesService,
    ChatService,
  ],
})
export class ChatModule {}
