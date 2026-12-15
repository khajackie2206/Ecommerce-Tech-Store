import { Anthropic } from '@anthropic-ai/sdk';
import type { ProductListItem } from '../products/dto/product-list.dto.js';
import type { ChatCatalog } from './chat-catalog.js';
import {
  ChatAiService,
  describeAiError,
  type ChatAiConfig,
} from './chat-ai.service.js';
import type { ChatInput } from './chat.types.js';

// Tests never call the real Claude API: the client is a fake that plays recorded turns.

const IPHONE: ProductListItem = {
  id: 2,
  name: 'iPhone 17',
  slug: 'iphone-17',
  shortDescription: null,
  thumbnailUrl: null,
  isFeatured: false,
  category: { name: 'Điện thoại', slug: 'dien-thoai' },
  brand: { name: 'Apple', slug: 'apple' },
  fromPrice: 22_990_000,
  listPrice: 22_990_000,
  inStock: true,
};

// A response of the Messages API, with only the fields the service reads
function response(
  stopReason: string,
  ...content: Record<string, unknown>[]
): unknown {
  return { stop_reason: stopReason, content };
}
const text = (value: string) => ({ type: 'text', text: value });
const toolUse = (id: string, name: string, input: unknown) => ({
  type: 'tool_use',
  id,
  name,
  input,
});

describe('ChatAiService', () => {
  const create = vi.fn();
  const catalog = {
    search: vi.fn(() =>
      Promise.resolve({ items: [IPHONE], score: 2, closest: [IPHONE] }),
    ),
    product: vi.fn(() => Promise.resolve(null)),
    order: vi.fn(),
    recentOrders: vi.fn(),
  };
  const config = {
    client: { beta: { messages: { create } } } as unknown as Anthropic,
    model: 'claude-opus-5-5',
  } satisfies ChatAiConfig;
  const service = new ChatAiService(config, catalog as unknown as ChatCatalog);

  const input = (extra: Partial<ChatInput> = {}): ChatInput => ({
    message: 'iphone 17 giá bao nhiêu',
    lang: 'vi',
    history: [],
    ...extra,
  });
  // The request body of the n-th call to the API
  const request = (call: number) =>
    create.mock.calls[call][0] as {
      messages: { role: string; content: unknown }[];
      system: { text: string }[];
    };

  beforeEach(() => {
    create.mockReset();
    catalog.search.mockClear();
  });

  it('runs the tools Claude asks for and turns the products line into cards', async () => {
    create
      .mockResolvedValueOnce(
        response(
          'tool_use',
          toolUse('call-1', 'search_products', { query: 'iphone 17' }),
        ),
      )
      .mockResolvedValueOnce(
        response(
          'end_turn',
          text('iPhone 17 giá 22.990.000đ, còn hàng.\n[[products: iphone-17]]'),
        ),
      );

    const reply = await service.answer(input());

    expect(reply).toEqual({
      reply: 'iPhone 17 giá 22.990.000đ, còn hàng.',
      products: [IPHONE],
      source: 'ai',
    });
    expect(catalog.search).toHaveBeenCalledWith(
      expect.objectContaining({ words: ['iphone', '17'] }),
    );
    // The second request carries Claude's tool call and the real search result
    const [, assistant, results] = request(1).messages;
    expect(assistant.role).toBe('assistant');
    expect(results).toEqual({
      role: 'user',
      content: [
        expect.objectContaining({
          type: 'tool_result',
          tool_use_id: 'call-1',
          content: expect.stringContaining('"price":22990000'),
        }),
      ],
    });
  });

  it('shows no card for a product the tools never returned and the database does not have', async () => {
    create.mockResolvedValueOnce(
      response('end_turn', text('Có mẫu này nhé.\n[[products: iphone-99]]')),
    );
    const reply = await service.answer(input());
    expect(reply.products).toBeUndefined();
    expect(catalog.product).toHaveBeenCalledWith('iphone-99');
  });

  it('sends the history, starting with a customer message', async () => {
    create.mockResolvedValueOnce(response('end_turn', text('Dạ có ạ.')));
    await service.answer(
      input({
        message: 'cái nào rẻ hơn?',
        lang: 'en',
        history: [
          { role: 'assistant', text: 'Welcome!' },
          { role: 'user', text: 'iphone' },
          { role: 'assistant', text: 'Here you go', products: ['iphone-17'] },
        ],
      }),
    );
    expect(request(0).messages).toEqual([
      { role: 'user', content: 'iphone' },
      {
        role: 'assistant',
        content: 'Here you go\n[products shown: iphone-17]',
      },
      { role: 'user', content: 'cái nào rẻ hơn?' },
    ]);
    expect(request(0).system[1].text).toContain('Reply language: English');
  });

  it('never looks up orders for a guest', async () => {
    create
      .mockResolvedValueOnce(
        response('tool_use', toolUse('call-1', 'get_my_orders', {})),
      )
      .mockResolvedValueOnce(response('end_turn', text('Bạn đăng nhập nhé.')));
    await service.answer(input({ message: 'đơn của tôi đâu' }));
    expect(catalog.recentOrders).not.toHaveBeenCalled();
    expect(JSON.stringify(request(1).messages[2])).toContain('not_logged_in');
  });

  it('returns a bad tool input to Claude as an error instead of failing', async () => {
    create
      .mockResolvedValueOnce(
        response(
          'tool_use',
          toolUse('call-1', 'search_products', { max_price: 'cheap' }),
        ),
      )
      .mockResolvedValueOnce(response('end_turn', text('OK')));
    await service.answer(input());
    expect(request(1).messages[2].content).toEqual([
      expect.objectContaining({ is_error: true }),
    ]);
  });

  it('fails on a refusal, so the rule-based bot can answer', async () => {
    create.mockResolvedValueOnce(response('refusal'));
    await expect(service.answer(input())).rejects.toThrow('declined');
  });

  it('is disabled without a configuration', () => {
    expect(
      new ChatAiService(null, catalog as unknown as ChatCatalog).enabled,
    ).toBe(false);
  });
});

describe('describeAiError', () => {
  it('explains connection problems', () => {
    expect(describeAiError(new Anthropic.APIConnectionError({}))).toContain(
      'cannot reach',
    );
  });
});
