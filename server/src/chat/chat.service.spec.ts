import type { ChatAiService } from './chat-ai.service.js';
import type { ChatRulesService } from './chat-rules.service.js';
import { ChatService } from './chat.service.js';
import type { ChatInput, ChatLink } from './chat.types.js';

describe('ChatService', () => {
  const input: ChatInput = { message: 'hi', lang: 'vi', history: [] };
  const rules = {
    answer: vi.fn(() => Promise.resolve({ reply: 'rules', source: 'rules' })),
    contactLinks: vi.fn(() => Promise.resolve([] as ChatLink[])),
  };
  const ai = {
    enabled: true,
    answer: vi.fn(() => Promise.resolve({ reply: 'ai', source: 'ai' })),
  };
  const service = new ChatService(
    ai as unknown as ChatAiService,
    rules as unknown as ChatRulesService,
  );

  beforeEach(() => {
    ai.enabled = true;
    rules.answer.mockClear();
  });

  it('lets Claude answer when it is configured', async () => {
    expect((await service.answer(input)).reply).toBe('ai');
    expect(rules.answer).not.toHaveBeenCalled();
  });

  it('adds the Messenger / Zalo buttons under a Claude answer about contacting the shop', async () => {
    const zalo = { label: 'Chat qua Zalo', url: 'https://zalo.me/123' };
    rules.contactLinks.mockResolvedValueOnce([zalo]);
    const reply = await service.answer({
      ...input,
      message: 'shop có zalo không',
    });
    expect(reply).toEqual({ reply: 'ai', source: 'ai', links: [zalo] });
  });

  it('uses the rules without an API key', async () => {
    ai.enabled = false;
    expect((await service.answer(input)).reply).toBe('rules');
  });

  it('falls back to the rules when Claude fails', async () => {
    ai.answer.mockRejectedValueOnce(new Error('network down'));
    expect((await service.answer(input)).reply).toBe('rules');
  });
});
