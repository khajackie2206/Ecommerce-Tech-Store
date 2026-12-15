import { NotFoundException } from '@nestjs/common';
import type { Lang } from '../common/i18n/translate.js';
import type { Order } from '../orders/entities/order.entity.js';
import type { OrdersService } from '../orders/orders.service.js';
import type { ProductListItem } from '../products/dto/product-list.dto.js';
import type { Product } from '../products/entities/product.entity.js';
import type { ProductsService } from '../products/products.service.js';
import type {
  SettingsService,
  ShopSettings,
} from '../settings/settings.service.js';
import { ChatCatalog } from './chat-catalog.js';
import { ChatRulesService } from './chat-rules.service.js';
import type { ChatInput, ChatTurn } from './chat.types.js';

// A product as the list endpoint returns it
function product(
  name: string,
  category: string,
  brand: string,
  price: number,
): ProductListItem {
  return {
    id: price,
    name,
    slug: name.toLowerCase().replace(/\s+/g, '-'),
    shortDescription: null,
    thumbnailUrl: null,
    isFeatured: false,
    category: { name: category, slug: category },
    brand: { name: brand, slug: brand },
    fromPrice: price,
    listPrice: price,
    inStock: true,
  };
}

const CATALOG = [
  product('iPhone 17 Pro Max', 'dien-thoai', 'apple', 37_990_000),
  product('iPhone 17 Pro', 'dien-thoai', 'apple', 30_990_000),
  product('iPhone 17', 'dien-thoai', 'apple', 22_990_000),
  product('Samsung Galaxy A56 5G', 'dien-thoai', 'samsung', 9_490_000),
  product('ASUS ROG Strix G16', 'laptop', 'asus', 45_990_000),
  product('Lenovo Legion 5', 'laptop', 'lenovo', 36_990_000),
  product('Dell Inspiron 15 3530', 'laptop', 'dell', 15_990_000),
  product('AirPods 4', 'phu-kien', 'apple', 3_190_000),
  product('Tai nghe Sony WH-1000XM6', 'phu-kien', 'sony', 9_990_000),
  product('Chuột Logitech MX Master 3S', 'phu-kien', 'logitech', 2_290_000),
];

// Versions and specs of a few products (the others get one version at the list price)
const DETAILS: Record<string, Partial<Product>> = {
  'iphone-17-pro': {
    specs: { 'Màn hình': '6.3 inch', Chip: 'Apple A19 Pro' },
    variants: [
      variant('256GB - Cam vũ trụ', 'Cam vũ trụ', 30_990_000, 5),
      variant('512GB - Bạc', 'Bạc', 36_990_000, 0),
    ] as Product['variants'],
  },
  'iphone-17': {
    specs: { 'Màn hình': '6.1 inch', Chip: 'Apple A19' },
  },
};

function variant(
  name: string,
  color: string | null,
  price: number,
  stock: number,
) {
  return {
    id: price,
    name,
    color,
    storage: null,
    price,
    salePrice: null,
    stock,
  };
}

// What ProductsService.findBySlug returns: the full product with its variants
function fullProduct(item: ProductListItem): Product {
  return Object.assign(
    {},
    item,
    {
      description: null,
      specs: null,
      isActive: true,
      variants: [variant(item.name, null, item.fromPrice, 3)],
      images: [],
    },
    DETAILS[item.slug],
  ) as unknown as Product;
}

const ORDER = {
  code: 'TS261108K3P9QZ',
  status: 'shipping',
  total: 23_020_000,
  createdAt: new Date('2026-11-08T03:00:00Z'),
  items: [{ quantity: 1 }, { quantity: 2 }],
} as unknown as Order;

describe('ChatRulesService', () => {
  // Fake ProductsService.findAll: applies category, brand, price and sort like the real query
  const findAll = vi.fn(
    (query: {
      category?: string;
      brand?: string;
      minPrice?: number;
      maxPrice?: number;
      sort?: string;
    }) => {
      const items = CATALOG.filter(
        (item) =>
          (!query.category || item.category.slug === query.category) &&
          (!query.brand || item.brand.slug === query.brand) &&
          (query.minPrice === undefined || item.fromPrice >= query.minPrice) &&
          (query.maxPrice === undefined || item.fromPrice <= query.maxPrice),
      ).sort((a, b) =>
        query.sort === 'price_asc'
          ? a.fromPrice - b.fromPrice
          : b.fromPrice - a.fromPrice,
      );
      return Promise.resolve({
        items,
        total: items.length,
        page: 1,
        limit: 100,
      });
    },
  );
  const findBySlug = vi.fn((slug: string) => {
    const item = CATALOG.find((entry) => entry.slug === slug);
    return item
      ? Promise.resolve(fullProduct(item))
      : Promise.reject(new NotFoundException());
  });
  const findMineByCode = vi.fn((userId: string, code: string) =>
    code === ORDER.code
      ? Promise.resolve(ORDER)
      : Promise.reject(new NotFoundException()),
  );
  const findMine = vi.fn(() =>
    Promise.resolve({ items: [ORDER], total: 1, page: 1, limit: 3 }),
  );
  let settings: ShopSettings;

  const catalog = new ChatCatalog(
    { findAll, findBySlug } as unknown as ProductsService,
    { findMineByCode, findMine } as unknown as OrdersService,
  );
  const service = new ChatRulesService(catalog, {
    getAll: () => Promise.resolve(settings),
  } as unknown as SettingsService);

  const ask = (
    message: string,
    lang: Lang = 'vi',
    extra: Partial<ChatInput> = {},
  ) => service.answer({ message, lang, history: [], ...extra });
  const names = (reply: { products?: ProductListItem[] }) =>
    reply.products?.map((item) => item.name);
  // The conversation so far: a question and the product cards of the answer
  const shown = (question: string, slugs: string[]): ChatTurn[] => [
    { role: 'user', text: question },
    { role: 'assistant', text: '...', products: slugs },
  ];

  beforeEach(() => {
    findAll.mockClear();
    settings = { facebookUrl: '', messengerUrl: '', zaloUrl: '' };
  });

  describe('shop questions', () => {
    it('answers shipping questions with the real fee rule, without searching', async () => {
      const reply = await ask('Phí ship laptop bao nhiêu?');
      expect(reply.reply).toContain('2.000.000đ');
      expect(reply.reply).toContain('30.000đ');
      expect(reply.source).toBe('rules');
      expect(findAll).not.toHaveBeenCalled();
    });

    it('answers in English', async () => {
      const reply = await ask('what is the return policy', 'en');
      expect(reply.reply).toContain('30 days');
    });

    it('treats "số điện thoại" as a contact question, not a phone search', async () => {
      const reply = await ask('cho mình xin số điện thoại shop');
      expect(reply.reply).toContain('1800 1234');
      expect(reply.products).toBeUndefined();
      expect(reply.links).toBeUndefined();
    });

    it('offers the Messenger and Zalo links the admin has set', async () => {
      settings = {
        facebookUrl: '',
        messengerUrl: 'https://m.me/techstore',
        zaloUrl: 'https://zalo.me/123',
      };
      const reply = await ask('cho mình chat zalo với nhân viên');
      expect(reply.links).toEqual([
        { label: 'Chat qua Messenger', url: 'https://m.me/techstore' },
        { label: 'Chat qua Zalo', url: 'https://zalo.me/123' },
      ]);
    });

    it('gives the contact links for Claude answers only when the shop is asked about', async () => {
      settings = {
        facebookUrl: 'https://facebook.com/techstore',
        messengerUrl: '',
        zaloUrl: 'https://zalo.me/123',
      };
      const input = { lang: 'vi' as const, history: [] };
      expect(
        await service.contactLinks({ ...input, message: 'shop có zalo không' }),
      ).toEqual([
        { label: 'Chat qua Zalo', url: 'https://zalo.me/123' },
        { label: 'Fanpage Facebook', url: 'https://facebook.com/techstore' },
      ]);
      expect(
        await service.contactLinks({ ...input, message: 'laptop gaming' }),
      ).toEqual([]);
    });

    it('links order questions to the order page', async () => {
      const reply = await ask('kiem tra don hang');
      expect(reply.links).toEqual([
        { label: 'Đơn hàng của tôi', url: '/tai-khoan/don-hang' },
      ]);
    });
  });

  describe('orders', () => {
    it('asks guests to log in before looking up an order code', async () => {
      const reply = await ask('đơn TS261108K3P9QZ tới đâu rồi');
      expect(reply.reply).toContain('đăng nhập');
      expect(findMineByCode).not.toHaveBeenCalled();
    });

    it('tells a logged-in customer the status of their order', async () => {
      const reply = await ask('đơn ts261108k3p9qz tới đâu rồi', 'vi', {
        userId: 'user-1',
      });
      expect(findMineByCode).toHaveBeenCalledWith('user-1', 'TS261108K3P9QZ');
      expect(reply.reply).toContain('Đang giao');
      expect(reply.reply).toContain('23.020.000đ');
      expect(reply.reply).toContain('3 sản phẩm');
      expect(reply.links?.[0].url).toBe('/tai-khoan/don-hang/TS261108K3P9QZ');
    });

    it('says so when the code is not one of their orders', async () => {
      const reply = await ask('TS261108AAAAAA', 'vi', { userId: 'user-1' });
      expect(reply.reply).toContain('không tìm thấy đơn TS261108AAAAAA');
    });

    it('lists the latest orders of a logged-in customer', async () => {
      const reply = await ask('đơn hàng của tôi', 'en', { userId: 'user-1' });
      expect(reply.reply).toContain('TS261108K3P9QZ: Shipping');
    });
  });

  describe('product search', () => {
    it('searches phones under a price, without accents', async () => {
      const reply = await ask('dien thoai duoi 10 trieu');
      expect(findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          category: 'dien-thoai',
          maxPrice: 10_000_000,
        }),
      );
      expect(names(reply)).toEqual(['Samsung Galaxy A56 5G']);
      expect(reply.links?.[0].url).toBe(
        '/san-pham?category=dien-thoai&maxPrice=10000000',
      );
    });

    it('narrows to the model named in the message', async () => {
      const reply = await ask('iPhone 17 Pro');
      expect(names(reply)).toEqual(['iPhone 17 Pro Max', 'iPhone 17 Pro']);
    });

    it('finds gaming laptops by their product lines', async () => {
      const reply = await ask('laptop gaming');
      expect(names(reply)).toEqual(['ASUS ROG Strix G16', 'Lenovo Legion 5']);
    });

    it('understands typing mistakes', async () => {
      const reply = await ask('lapptop gamming');
      expect(names(reply)).toEqual(['ASUS ROG Strix G16', 'Lenovo Legion 5']);
      expect(names(await ask('dien thoai samsnug'))).toEqual([
        'Samsung Galaxy A56 5G',
      ]);
    });

    it('finds headphones whose names do not say "tai nghe"', async () => {
      const reply = await ask('tai nghe');
      expect(names(reply)).toEqual(['Tai nghe Sony WH-1000XM6', 'AirPods 4']);
    });

    it('sorts cheapest first when asked for cheap products', async () => {
      await ask('laptop giá rẻ cho sinh viên');
      expect(findAll).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'laptop', sort: 'price_asc' }),
      );
    });

    it('says so when nothing matches', async () => {
      const reply = await ask('điện thoại dưới 1 triệu');
      expect(reply.products).toBeUndefined();
      expect(reply.reply).toContain('chưa có sản phẩm');
    });
  });

  describe('one product', () => {
    it('answers the price, colors and versions of the product named', async () => {
      const reply = await ask('iPhone 17 Pro giá bao nhiêu');
      expect(names(reply)).toEqual(['iPhone 17 Pro']);
      expect(reply.reply).toContain('giá từ 30.990.000đ');
      expect(reply.reply).toContain('Màu: Cam vũ trụ, Bạc');
      expect(reply.reply).toContain('512GB - Bạc: 36.990.000đ (hết hàng)');
    });

    it('lists the specs only when asked', async () => {
      const reply = await ask('cấu hình iphone 17 pro');
      expect(reply.reply).toContain('Chip: Apple A19 Pro');
      expect((await ask('iphone 17 pro con hang khong')).reply).not.toContain(
        'Chip',
      );
    });

    it('understands "it" as the product of the previous answer', async () => {
      const reply = await ask('còn màu nào?', 'vi', {
        history: shown('iphone 17 pro giá', ['iphone-17-pro']),
      });
      expect(reply.reply).toContain('Cam vũ trụ, Bạc');
    });

    it('understands "the second one"', async () => {
      const reply = await ask('cái thứ 2 giá bao nhiêu', 'vi', {
        history: shown('điện thoại', ['samsung-galaxy-a56-5g', 'iphone-17']),
      });
      expect(names(reply)).toEqual(['iPhone 17']);
    });

    it('does not pretend to know a model that does not exist', async () => {
      const reply = await ask('iphone 99 giá bao nhiêu');
      expect(reply.products?.length).toBeGreaterThan(1);
    });
  });

  describe('compare', () => {
    it('compares the two products named in the message', async () => {
      const reply = await ask('so sánh iPhone 17 và iPhone 17 Pro');
      expect(names(reply)).toEqual(['iPhone 17', 'iPhone 17 Pro']);
      expect(reply.reply).toContain('Chip: Apple A19 | Apple A19 Pro');
      expect(reply.reply).toContain('iPhone 17 rẻ hơn 8.000.000đ');
    });

    it('compares the first two products of the previous answer', async () => {
      const reply = await ask('so sánh 2 sản phẩm đầu', 'vi', {
        history: shown('iphone', ['iphone-17-pro', 'iphone-17']),
      });
      expect(names(reply)).toEqual(['iPhone 17 Pro', 'iPhone 17']);
    });

    it('asks which products to compare when it cannot tell', async () => {
      expect((await ask('so sánh')).reply).toContain(
        'so sánh hai sản phẩm nào',
      );
    });
  });

  describe('follow-ups', () => {
    it('finds cheaper products of the same kind', async () => {
      const reply = await ask('có cái nào rẻ hơn không', 'vi', {
        history: shown('iphone 17 pro', ['iphone-17-pro-max', 'iphone-17-pro']),
      });
      expect(reply.reply).toContain('rẻ hơn');
      expect(names(reply)).toEqual(['iPhone 17']);
    });

    it('finds higher-end products, dropping the old price limit', async () => {
      const reply = await ask('anything better?', 'en', {
        history: shown('điện thoại dưới 10 triệu', ['samsung-galaxy-a56-5g']),
      });
      expect(names(reply)).toEqual([
        'iPhone 17',
        'iPhone 17 Pro',
        'iPhone 17 Pro Max',
      ]);
    });

    it('looks in the whole category when the narrow group has nothing cheaper', async () => {
      const reply = await ask('rẻ hơn', 'vi', {
        history: shown('laptop gaming', [
          'asus-rog-strix-g16',
          'lenovo-legion-5',
        ]),
      });
      expect(names(reply)).toEqual(['Dell Inspiron 15 3530']);
      expect(reply.links?.[0].url).toBe(
        '/san-pham?category=laptop&maxPrice=36989999&sort=price_desc',
      );
    });

    it('says so when there is nothing cheaper', async () => {
      const reply = await ask('rẻ hơn nữa', 'vi', {
        history: shown('điện thoại dưới 10 triệu', ['samsung-galaxy-a56-5g']),
      });
      expect(reply.products).toBeUndefined();
      expect(reply.reply).toContain('rẻ nhất');
    });
  });

  it('greets back and falls back to suggestions', async () => {
    expect((await ask('Xin chào')).reply).toContain('trợ lý TechStore');
    const unknown = await ask('thời tiết hôm nay thế nào');
    expect(unknown.reply).toContain('chưa hiểu');
    expect(unknown.suggestions).toHaveLength(4);
  });
});
