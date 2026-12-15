import { Injectable } from '@nestjs/common';
import type { Lang } from '../common/i18n/translate.js';
import type { Order } from '../orders/entities/order.entity.js';
import { FREE_SHIPPING_FROM, SHIPPING_FEE } from '../orders/orders.service.js';
import type { ProductSort } from '../products/dto/list-products-query.dto.js';
import type { ProductListItem } from '../products/dto/product-list.dto.js';
import type { Product } from '../products/entities/product.entity.js';
import {
  SettingsService,
  type ShopSettings,
} from '../settings/settings.service.js';
import {
  ChatCatalog,
  effectivePrice,
  toListItem,
  type CatalogFilters,
} from './chat-catalog.js';
import {
  findOrderCode,
  fixTypos,
  hasPhrase,
  normalize,
  parsePrice,
  removePhrases,
  words,
  type PriceRange,
} from './chat-text.js';
import { TEXTS, formatDate, formatVnd, specLabel } from './chat-texts.js';
import {
  BRAND_WORDS,
  CATEGORY_WORDS,
  CHEAP_WORDS,
  CHEAPER_WORDS,
  COLOR_WORDS,
  COMPARE_SEPARATOR,
  COMPARE_STRONG_WORDS,
  COMPARE_WEAK_WORDS,
  FAQ_WORDS,
  GAMING_HINT,
  GREETING_WORDS,
  KEEP_WORDS,
  MORE_WORDS,
  NAME_HINTS,
  ORDINAL_WORDS,
  PREMIUM_WORDS,
  PRICE_WORDS,
  PRICIER_WORDS,
  PRODUCT_LINE_WORDS,
  SPEC_WORDS,
  STOCK_WORDS,
  STOP_WORDS,
  THANKS_WORDS,
  VOCABULARY,
  type FaqIntent,
} from './chat-words.js';
import type { ChatInput, ChatLink, ChatReply, ChatTurn } from './chat.types.js';

// Most products shown in one answer, most variants / specs listed for one product
const MAX_PRODUCTS = 4;
const MAX_VARIANTS = 6;
const MAX_SPECS = 6;

const DETAIL_WORDS = [
  ...PRICE_WORDS,
  ...STOCK_WORDS,
  ...COLOR_WORDS,
  ...SPEC_WORDS,
];
const FOLLOW_UP_WORDS = [...CHEAPER_WORDS, ...PRICIER_WORDS, ...MORE_WORDS];
// Words of "so sánh 2 sản phẩm đầu" that do not name a product
const COMPARE_FILLER = [
  'san pham',
  'sp',
  'dau',
  'dau tien',
  'hai',
  'ca hai',
  'tren',
  'first',
  'two',
  'both',
  'products',
  'items',
  'ones',
  'these',
  'them',
];

type Texts = (typeof TEXTS)[Lang];

// What the customer is looking for, read from the message
interface SearchPlan extends PriceRange {
  category?: string;
  brand?: string;
  sort?: ProductSort;
  // Name parts from NAME_HINTS: a product must contain at least one of them
  nameHints: string[];
  // Other words of the message (model names such as "s25", "17", "pro")
  words: string[];
}

// Rule-based shop assistant: no AI service, no API key, no cost.
// Used alone when no ANTHROPIC_API_KEY is set, and as the backup when Claude fails.
// It understands: shop questions (FAQ), product searches, one product's price / stock /
// colors / specs, "so sánh A và B", follow-ups ("rẻ hơn", "còn cái nào khác") and order codes.
@Injectable()
export class ChatRulesService {
  constructor(
    private readonly catalog: ChatCatalog,
    private readonly settings: SettingsService,
  ) {}

  async answer(input: ChatInput): Promise<ChatReply> {
    return { ...(await this.reply(input)), source: 'rules' };
  }

  // The shop's Messenger / Zalo / Facebook buttons when the message asks how to reach the shop,
  // otherwise none. Lets ChatService add the same buttons under an answer written by Claude.
  async contactLinks(input: ChatInput): Promise<ChatLink[]> {
    const faq = FAQ_WORDS.find(([, phrases]) =>
      hasPhrase(clean(input.message), phrases),
    );
    if (faq?.[0] !== 'contact') return [];
    return socialLinks(await this.settings.getAll(), TEXTS[input.lang]);
  }

  private async reply(input: ChatInput): Promise<ChatReply> {
    const t = TEXTS[input.lang];
    // "lapptop samsnug" -> "laptop samsung"
    const text = clean(input.message);

    const code = findOrderCode(text);
    if (code) return this.orderReply(code, input);

    if (hasPhrase(text, [...COMPARE_STRONG_WORDS, ...COMPARE_WEAK_WORDS])) {
      const compared = await this.compareReply(text, input);
      if (compared) return compared;
    }

    const faq = FAQ_WORDS.find(([, phrases]) => hasPhrase(text, phrases));
    if (faq) return this.faqReply(faq[0], input);

    const plan = this.readPlan(text);

    // "iphone 17 pro còn hàng không", "nó có màu gì"
    if (hasPhrase(text, DETAIL_WORDS)) {
      const product = await this.oneProduct(text, plan, input.history);
      if (product) return this.detailReply(product, text, input.lang);
    }

    // "có cái nào rẻ hơn không": about the products of the previous answer
    if (!hasMainFilters(plan) && hasPhrase(text, FOLLOW_UP_WORDS)) {
      const followUp = await this.followUpReply(text, input);
      if (followUp) return followUp;
    }

    const items = await this.searchPlan(plan);
    if (items) {
      if (items.length === 0) {
        return { reply: t.notFound, suggestions: t.suggestions };
      }
      const shown = items.slice(0, MAX_PRODUCTS);
      return {
        reply:
          items.length > shown.length
            ? t.foundMore(shown.length, items.length)
            : t.found(shown.length),
        products: shown,
        links: [{ label: t.seeAll, url: listUrl(plan) }],
        suggestions: shown.length > 1 ? t.afterList : t.afterDetail,
      };
    }

    if (hasPhrase(text, GREETING_WORDS)) {
      return { reply: t.greeting, suggestions: t.suggestions };
    }
    if (hasPhrase(text, THANKS_WORDS)) return { reply: t.thanks };
    return { reply: t.fallback, suggestions: t.suggestions };
  }

  // ---------------------------------------------------------------- FAQ

  private async faqReply(
    intent: FaqIntent,
    input: ChatInput,
  ): Promise<ChatReply> {
    const { lang } = input;
    const t = TEXTS[lang];
    switch (intent) {
      case 'shipping':
        return {
          reply: t.shipping(
            formatVnd(FREE_SHIPPING_FROM, lang),
            formatVnd(SHIPPING_FEE, lang),
          ),
        };
      case 'order':
        return input.userId
          ? this.recentOrdersReply(input.userId, lang)
          : {
              reply: t.order,
              links: [{ label: t.myOrders, url: '/tai-khoan/don-hang' }],
            };
      case 'account':
        return {
          reply: t.account,
          links: [
            { label: t.account_link, url: '/tai-khoan' },
            { label: t.register, url: '/dang-ky' },
          ],
        };
      case 'contact': {
        const links = socialLinks(await this.settings.getAll(), t);
        return links.length > 0
          ? { reply: `${t.contact}\n${t.contactSocial}`, links }
          : { reply: t.contact };
      }
      default:
        return { reply: t[intent] };
    }
  }

  // ---------------------------------------------------------------- Orders

  private async orderReply(code: string, input: ChatInput): Promise<ChatReply> {
    const { lang } = input;
    const t = TEXTS[lang];
    if (!input.userId) {
      return {
        reply: t.orderLogin,
        links: [{ label: t.login, url: '/dang-nhap' }],
      };
    }
    const order = await this.catalog.order(input.userId, code);
    if (!order) {
      return {
        reply: t.orderNotFound(code),
        links: [{ label: t.myOrders, url: '/tai-khoan/don-hang' }],
      };
    }
    return {
      reply: `${orderLine(order, lang)}\n${t.statusHint[order.status]}`,
      links: [{ label: t.viewOrder, url: `/tai-khoan/don-hang/${order.code}` }],
    };
  }

  private async recentOrdersReply(
    userId: string,
    lang: Lang,
  ): Promise<ChatReply> {
    const t = TEXTS[lang];
    const orders = await this.catalog.recentOrders(userId);
    if (orders.length === 0) {
      return {
        reply: t.noOrders,
        links: [{ label: t.seeAll, url: '/san-pham' }],
      };
    }
    const lines = orders.map(
      (order) =>
        `• ${order.code}: ${t.status[order.status]}, ${formatVnd(Number(order.total), lang)}`,
    );
    return {
      reply: [t.recentOrders, ...lines].join('\n'),
      links: [{ label: t.myOrders, url: '/tai-khoan/don-hang' }],
    };
  }

  // ---------------------------------------------------------------- One product

  // The product a detail question is about: named in the message ("iphone 17 pro giá bao nhiêu"),
  // or one of the products of the previous answer ("cái thứ 2 còn hàng không", "nó màu gì")
  private async oneProduct(
    text: string,
    plan: SearchPlan,
    history: ChatTurn[],
  ): Promise<Product | null> {
    if (plan.words.length > 0) {
      const named = await this.resolveByName(text);
      if (named) return named;
    }
    // The message names another category or brand: not about the previous products
    if (plan.category || plan.brand) return null;

    const shown = lastShown(history);
    const ordinal = ORDINAL_WORDS.find(([, phrases]) =>
      hasPhrase(text, phrases),
    );
    const slug = ordinal
      ? shown[ordinal[0]]
      : shown.length === 1
        ? shown[0]
        : undefined;
    return slug ? this.catalog.product(slug) : null;
  }

  // Exactly one product whose name matches the text, or null when unsure.
  // Model numbers must all match: "iphone 99" is not the iPhone 17.
  private async resolveByName(text: string): Promise<Product | null> {
    const plan = this.readPlan(text);
    if (plan.words.length === 0) return null;
    const result = await this.catalog.search({
      category: plan.category,
      brand: plan.brand,
      nameHints: plan.nameHints,
      words: plan.words,
    });
    if (result.closest.length !== 1 || result.score * 2 < plan.words.length) {
      return null;
    }
    const match = result.closest[0];
    const nameWords = words(normalize(match.name));
    const numbers = plan.words.filter((word) => /\d/.test(word));
    if (!numbers.every((word) => nameWords.includes(word))) return null;
    return this.catalog.product(match.slug);
  }

  private detailReply(product: Product, text: string, lang: Lang): ChatReply {
    const t = TEXTS[lang];
    const card = toListItem(product);

    let head = t.priceFrom(product.name, formatVnd(card.fromPrice, lang));
    if (card.listPrice > card.fromPrice) {
      head += t.listPrice(formatVnd(card.listPrice, lang));
    }
    const lines = [`${head}. ${card.inStock ? t.inStock : t.outOfStock}`];

    const colors = [
      ...new Set(product.variants.map((variant) => variant.color)),
    ].filter((color) => color !== null);
    if (colors.length > 0) lines.push(t.colors(colors.join(', ')));

    if (product.variants.length > 1) {
      lines.push(t.variants);
      for (const variant of product.variants.slice(0, MAX_VARIANTS)) {
        const price = formatVnd(effectivePrice(variant), lang);
        const soldOut = variant.stock > 0 ? '' : ` (${t.soldOut})`;
        lines.push(`• ${variant.name}: ${price}${soldOut}`);
      }
    }

    // Specs only when asked: they make the bubble long
    const specs = Object.entries(product.specs ?? {});
    if (specs.length > 0 && hasPhrase(text, SPEC_WORDS)) {
      lines.push(t.specs);
      for (const [name, value] of specs.slice(0, MAX_SPECS)) {
        lines.push(`• ${specLabel(name, lang)}: ${value}`);
      }
    }
    return {
      reply: lines.join('\n'),
      products: [card],
      suggestions: hasPhrase(text, SPEC_WORDS)
        ? t.afterList.slice(0, 1)
        : t.afterDetail,
    };
  }

  // ---------------------------------------------------------------- Compare

  private async compareReply(
    text: string,
    input: ChatInput,
  ): Promise<ChatReply | null> {
    const t = TEXTS[input.lang];
    const rest = removePhrases(text, [
      ...COMPARE_STRONG_WORDS,
      ...COMPARE_WEAK_WORDS,
    ]);

    // "so sánh iphone 17 và galaxy s25": both products named in the message
    const found: Product[] = [];
    const parts = rest
      .split(COMPARE_SEPARATOR)
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      for (const part of parts) {
        const product = await this.resolveByName(part);
        if (product && !found.some((item) => item.id === product.id)) {
          found.push(product);
        }
        if (found.length === 2) break;
      }
    }

    // "so sánh 2 cái này": the first two products of the previous answer
    const strong = hasPhrase(text, COMPARE_STRONG_WORDS);
    const namesNothing =
      parts.length < 2 &&
      words(removePhrases(rest, COMPARE_FILLER)).every(
        (word) => STOP_WORDS.has(word) || /^\d$/.test(word),
      );
    if (found.length < 2 && strong && namesNothing) {
      const shown = await this.catalog.products(
        lastShown(input.history).slice(0, 2),
      );
      if (shown.length === 2) found.splice(0, found.length, ...shown);
    }

    if (found.length === 2)
      return compareText(found[0], found[1], t, input.lang);
    return strong && namesNothing ? { reply: t.compareHow } : null;
  }

  // ---------------------------------------------------------------- Follow-ups

  private async followUpReply(
    text: string,
    input: ChatInput,
  ): Promise<ChatReply | null> {
    const t = TEXTS[input.lang];
    const shownSlugs = lastShown(input.history);
    if (shownSlugs.length === 0) return null;
    const shown = (await this.catalog.products(shownSlugs)).map(toListItem);
    if (shown.length === 0) return null;

    // Same kind of products as the last search ("laptop dưới 20 triệu"),
    // or the category of the product the customer was looking at
    const base = this.lastSearch(input.history);
    let filters: CatalogFilters = base
      ? {
          category: base.category,
          brand: base.brand,
          minPrice: base.minPrice,
          maxPrice: base.maxPrice,
          nameHints: base.nameHints,
        }
      : { category: shown[0].category.slug };

    const prices = shown.map((item) => item.fromPrice);
    let header: string;
    let empty: string;
    if (hasPhrase(text, CHEAPER_WORDS)) {
      filters = {
        ...filters,
        minPrice: undefined,
        maxPrice: Math.min(...prices) - 1,
        sort: 'price_desc', // the closest cheaper ones first
      };
      [header, empty] = [t.cheaper, t.noCheaper];
    } else if (hasPhrase(text, PRICIER_WORDS)) {
      filters = {
        ...filters,
        maxPrice: undefined,
        minPrice: Math.max(...prices) + 1,
        sort: 'price_asc',
      };
      [header, empty] = [t.pricier, t.noPricier];
    } else {
      [header, empty] = [t.more, t.noMore];
    }

    // Never show the same product twice in a row of follow-ups
    const seen = new Set(allShown(input.history));
    const freshOf = async (search: CatalogFilters) =>
      (await this.catalog.search(search)).items
        .filter((item) => !seen.has(item.slug))
        .slice(0, MAX_PRODUCTS);
    let fresh = await freshOf(filters);
    // Nothing left in a narrow group ("laptop gaming", one brand): look in the whole category
    if (
      fresh.length === 0 &&
      (filters.brand || filters.nameHints?.length) &&
      filters.category
    ) {
      filters = { ...filters, brand: undefined, nameHints: [] };
      fresh = await freshOf(filters);
    }
    if (fresh.length === 0) return { reply: empty, suggestions: t.suggestions };
    return {
      reply: header,
      products: fresh,
      links: [{ label: t.seeAll, url: listUrl(filters) }],
      suggestions: t.afterList,
    };
  }

  // The filters of the latest customer message that was a real search
  private lastSearch(history: ChatTurn[]): SearchPlan | undefined {
    for (const turn of [...history].reverse()) {
      if (turn.role !== 'user') continue;
      const plan = this.readPlan(clean(turn.text));
      if (hasMainFilters(plan)) return plan;
    }
    return undefined;
  }

  // ---------------------------------------------------------------- Search

  // Turn the message into filters: category, brand, price, sort and name words
  readPlan(text: string): SearchPlan {
    const { minPrice, maxPrice, rest } = parsePrice(text);
    let remaining = rest;

    const category = single(CATEGORY_WORDS, remaining);
    // "gaming" means gaming laptops, unless the customer asked for another category
    const hints = NAME_HINTS.filter(
      (hint) =>
        hasPhrase(remaining, hint.triggers) &&
        (hint !== GAMING_HINT || !category || category === 'laptop'),
    );
    const nameHints = hints.flatMap((hint) => hint.names);

    const brand = single(BRAND_WORDS, remaining);
    const sort: ProductSort | undefined = hasPhrase(remaining, CHEAP_WORDS)
      ? 'price_asc'
      : hasPhrase(remaining, PREMIUM_WORDS)
        ? 'price_desc'
        : undefined;

    // Remove every word already understood; what is left may be a model name
    remaining = removePhrases(remaining, [
      ...hints.flatMap((hint) => hint.triggers),
      ...Object.values(CATEGORY_WORDS)
        .flat()
        .filter((word) => !PRODUCT_LINE_WORDS.includes(word)),
      ...CHEAP_WORDS,
      ...PREMIUM_WORDS,
      ...DETAIL_WORDS,
      ...FOLLOW_UP_WORDS,
      ...ORDINAL_WORDS.flatMap(([, phrases]) => phrases),
    ]);
    const leftover = words(remaining).filter((word) => !STOP_WORDS.has(word));

    return {
      minPrice,
      maxPrice,
      category:
        category ?? (hints.includes(GAMING_HINT) ? 'laptop' : undefined),
      brand,
      sort,
      nameHints,
      words: leftover,
    };
  }

  // Run the search, or return null when the message is not about products at all
  private async searchPlan(
    plan: SearchPlan,
  ): Promise<ProductListItem[] | null> {
    const hasFilters = hasMainFilters(plan);
    if (!hasFilters && plan.words.length === 0) return null;

    const result = await this.catalog.search(plan);
    // Only unknown words ("thoi tiet hom nay"): not a product question
    if (plan.words.length > 0 && result.score === 0 && !hasFilters) return null;
    return result.items;
  }
}

// ---------------------------------------------------------------- Helpers

// Normalize and fix typos: "Lapptop Samsnug!" -> "laptop samsung"
function clean(message: string): string {
  return fixTypos(normalize(message), VOCABULARY, KEEP_WORDS);
}

function hasMainFilters(plan: SearchPlan): boolean {
  return (
    plan.category !== undefined ||
    plan.brand !== undefined ||
    plan.minPrice !== undefined ||
    plan.maxPrice !== undefined ||
    plan.nameHints.length > 0
  );
}

// The key whose words appear in the text, when exactly one key matches.
// "iphone hay samsung" names two brands: better not to filter by brand at all.
function single(
  table: Record<string, string[]>,
  text: string,
): string | undefined {
  const keys = Object.keys(table).filter((key) => hasPhrase(text, table[key]));
  return keys.length === 1 ? keys[0] : undefined;
}

// Slugs of the product cards of the latest bot answer that had some
function lastShown(history: ChatTurn[]): string[] {
  const turn = [...history]
    .reverse()
    .find((item) => item.role === 'assistant' && item.products?.length);
  return turn?.products ?? [];
}

// Slugs of every product card shown in the conversation
function allShown(history: ChatTurn[]): string[] {
  return history.flatMap((turn) => turn.products ?? []);
}

// Link to the product list page with the same filters, e.g. /san-pham?category=laptop&maxPrice=20000000
function listUrl(filters: CatalogFilters): string {
  const params = new URLSearchParams();
  if (filters.category) params.set('category', filters.category);
  if (filters.brand) params.set('brand', filters.brand);
  if (filters.minPrice !== undefined)
    params.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== undefined)
    params.set('maxPrice', String(filters.maxPrice));
  if (filters.sort) params.set('sort', filters.sort);
  const search = params.toString();
  return search ? `/san-pham?${search}` : '/san-pham';
}

// Messenger / Zalo / Facebook buttons, only for the links the admin has set
export function socialLinks(settings: ShopSettings, t: Texts): ChatLink[] {
  const links: ChatLink[] = [];
  if (settings.messengerUrl)
    links.push({ label: t.messenger, url: settings.messengerUrl });
  if (settings.zaloUrl) links.push({ label: t.zalo, url: settings.zaloUrl });
  if (settings.facebookUrl)
    links.push({ label: t.facebook, url: settings.facebookUrl });
  return links;
}

function orderLine(order: Order, lang: Lang): string {
  const t = TEXTS[lang];
  const items = (order.items ?? []).reduce(
    (sum, item) => sum + item.quantity,
    0,
  );
  return t.orderLine(
    order.code,
    t.status[order.status],
    formatVnd(Number(order.total), lang),
    items,
    formatDate(order.createdAt, lang),
  );
}

// Side-by-side comparison: price, brand, stock and the specs both products have
function compareText(a: Product, b: Product, t: Texts, lang: Lang): ChatReply {
  const [cardA, cardB] = [toListItem(a), toListItem(b)];
  const stock = (card: ProductListItem) =>
    card.inStock ? t.inStockShort : t.soldOut;
  const lines = [
    t.compare(a.name, b.name),
    `• ${t.price}: ${formatVnd(cardA.fromPrice, lang)} | ${formatVnd(cardB.fromPrice, lang)}`,
    `• ${t.brand}: ${a.brand.name} | ${b.brand.name}`,
    `• ${t.stock}: ${stock(cardA)} | ${stock(cardB)}`,
  ];
  const specsA = a.specs ?? {};
  const specsB = b.specs ?? {};
  const common = Object.keys(specsA)
    .filter((name) => name in specsB)
    .slice(0, MAX_SPECS);
  for (const name of common) {
    lines.push(`• ${specLabel(name, lang)}: ${specsA[name]} | ${specsB[name]}`);
  }
  const diff = Math.abs(cardA.fromPrice - cardB.fromPrice);
  if (diff > 0) {
    const cheaper = cardA.fromPrice < cardB.fromPrice ? a : b;
    lines.push(t.cheaperBy(cheaper.name, formatVnd(diff, lang)));
  }
  return { reply: lines.join('\n'), products: [cardA, cardB] };
}
