import type { Anthropic } from '@anthropic-ai/sdk';
import type { Order } from '../orders/entities/order.entity.js';
import type { ProductListItem } from '../products/dto/product-list.dto.js';
import type { Product } from '../products/entities/product.entity.js';
import {
  brandSlug,
  categorySlug,
  effectivePrice,
  toListItem,
  type ChatCatalog,
} from './chat-catalog.js';
import {
  findOrderCode,
  hasPhrase,
  normalize,
  removePhrases,
  words,
} from './chat-text.js';
import { NAME_HINTS, STOP_WORDS } from './chat-words.js';

// Tools Claude can call. They only READ data, and get_my_orders only ever sees the
// orders of the logged-in customer: the user id comes from the verified login token,
// never from what Claude or the customer writes.
export const CHAT_TOOLS: Anthropic.Beta.BetaTool[] = [
  {
    name: 'search_products',
    description:
      'Search the TechStore catalog. Returns up to 8 products with their current price in VND ' +
      '(the lowest price among versions, after discounts), the list price and whether any version ' +
      'is in stock. Use it for every question about which products exist, prices or recommendations.',
    input_schema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description:
            'Words of the product name or model, e.g. "iphone 17 pro", "rog", "airpods", "tai nghe". ' +
            'Leave out to list a whole category or price range.',
        },
        category: {
          type: 'string',
          description:
            'Category slug: dien-thoai (phones), laptop, tablet, phu-kien (accessories: headphones, ' +
            'chargers, cables, mice, power banks).',
        },
        brand: {
          type: 'string',
          description:
            'Brand, e.g. apple, samsung, xiaomi, asus, dell, lenovo, sony.',
        },
        min_price: {
          type: 'integer',
          description: 'Lowest price in VND, e.g. 10000000 for 10 million.',
        },
        max_price: {
          type: 'integer',
          description: 'Highest price in VND, e.g. 20000000 for 20 million.',
        },
        sort: {
          type: 'string',
          enum: ['price_asc', 'price_desc', 'newest'],
          description: 'Order of the results. Default: most expensive first.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_product_details',
    description:
      'Full details of one product: description, specs, and every version (color / storage) ' +
      'with its own price and stock. Use it for questions about one product, and call it once ' +
      'per product to compare products.',
    input_schema: {
      type: 'object',
      properties: {
        product: {
          type: 'string',
          description:
            'The product slug from search results (best), or its name, e.g. "iphone-17-pro".',
        },
      },
      required: ['product'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_my_orders',
    description:
      "The logged-in customer's own orders: status, total and items. Without a code it " +
      'returns the 5 latest orders. Returns not_logged_in when the customer is not logged in.',
    input_schema: {
      type: 'object',
      properties: {
        code: {
          type: 'string',
          description: 'An order code such as TS261108K3P9QZ.',
        },
      },
      additionalProperties: false,
    },
  },
];

// A tool input that does not have the expected shape: sent back to Claude as an error result
export class ToolInputError extends Error {}

// What the tools found, so the final answer can show product cards
export type SeenProducts = Map<string, ProductListItem>;

const MAX_RESULTS = 8;
const MAX_DESCRIPTION = 800;
const ORDER_STATUSES_TEXT = {
  pending: 'waiting for the shop to confirm (the customer can still cancel it)',
  confirmed: 'confirmed, being prepared',
  shipping: 'on its way',
  completed: 'delivered',
  cancelled: 'cancelled',
};

export async function runChatTool(
  name: string,
  input: unknown,
  catalog: ChatCatalog,
  userId: string | undefined,
  seen: SeenProducts,
): Promise<unknown> {
  const args = asObject(input);
  switch (name) {
    case 'search_products':
      return searchProducts(args, catalog, seen);
    case 'get_product_details':
      return productDetails(args, catalog, seen);
    case 'get_my_orders':
      return myOrders(args, catalog, userId);
    default:
      throw new ToolInputError(`Unknown tool: ${name}`);
  }
}

async function searchProducts(
  args: Record<string, unknown>,
  catalog: ChatCatalog,
  seen: SeenProducts,
): Promise<unknown> {
  const query = normalize(text(args, 'query') ?? '');
  // "tai nghe" -> products named AirPods / Buds / Tai nghe..., like the rule-based bot
  const hints = NAME_HINTS.filter((hint) => hasPhrase(query, hint.triggers));
  const queryWords = words(
    removePhrases(
      query,
      hints.flatMap((hint) => hint.triggers),
    ),
  ).filter((word) => !STOP_WORDS.has(word));

  const category = text(args, 'category');
  const brand = text(args, 'brand');
  const sort = text(args, 'sort');
  const result = await catalog.search({
    category: category ? categorySlug(category) : undefined,
    brand: brand ? brandSlug(brand) : undefined,
    minPrice: integer(args, 'min_price'),
    maxPrice: integer(args, 'max_price'),
    sort:
      sort === 'price_asc' || sort === 'price_desc' || sort === 'newest'
        ? sort
        : undefined,
    nameHints: hints.flatMap((hint) => hint.names),
    words: queryWords,
  });

  const items = result.items.slice(0, MAX_RESULTS);
  for (const item of items) seen.set(item.slug, item);
  return {
    total: result.items.length,
    ...(queryWords.length > 0 && result.score === 0
      ? {
          note: 'No product name matches the query words; these products only match the other filters.',
        }
      : {}),
    products: items.map((item) => ({
      slug: item.slug,
      name: item.name,
      brand: item.brand.name,
      category: item.category.slug,
      price: item.fromPrice,
      listPrice: item.listPrice,
      inStock: item.inStock,
      summary: item.shortDescription,
    })),
  };
}

async function productDetails(
  args: Record<string, unknown>,
  catalog: ChatCatalog,
  seen: SeenProducts,
): Promise<unknown> {
  const wanted = text(args, 'product');
  if (!wanted) throw new ToolInputError('product is required');

  const product = await findProduct(wanted, catalog);
  if (!product) {
    return { error: 'not_found', message: `No product matches "${wanted}".` };
  }
  const card = toListItem(product);
  seen.set(card.slug, card);
  return {
    slug: product.slug,
    name: product.name,
    brand: product.brand.name,
    category: product.category.name,
    price: card.fromPrice,
    listPrice: card.listPrice,
    inStock: card.inStock,
    summary: product.shortDescription,
    description: product.description?.slice(0, MAX_DESCRIPTION) ?? null,
    specs: product.specs ?? {},
    versions: product.variants.map((variant) => ({
      name: variant.name,
      color: variant.color,
      storage: variant.storage,
      price: effectivePrice(variant),
      listPrice: Number(variant.price),
      inStock: variant.stock > 0,
      stock: variant.stock,
    })),
  };
}

// By slug first; otherwise the one product whose name is closest to the text
async function findProduct(
  wanted: string,
  catalog: ChatCatalog,
): Promise<Product | null> {
  const slug = normalize(wanted).replace(/[^a-z0-9]+/g, '-');
  const bySlug = await catalog.product(slug);
  if (bySlug) return bySlug;

  const nameWords = words(normalize(wanted)).filter(
    (word) => !STOP_WORDS.has(word),
  );
  if (nameWords.length === 0) return null;
  const { closest, score } = await catalog.search({ words: nameWords });
  if (score === 0 || closest.length === 0) return null;
  return catalog.product(closest[0].slug);
}

async function myOrders(
  args: Record<string, unknown>,
  catalog: ChatCatalog,
  userId: string | undefined,
): Promise<unknown> {
  if (!userId) {
    return {
      error: 'not_logged_in',
      message:
        'The customer is not logged in. Ask them to log in (page /dang-nhap) to see their orders.',
    };
  }
  const rawCode = text(args, 'code');
  if (rawCode) {
    const code = findOrderCode(normalize(rawCode));
    const order = code ? await catalog.order(userId, code) : null;
    return order
      ? describeOrder(order)
      : {
          error: 'not_found',
          message: `The customer has no order with code ${rawCode}.`,
        };
  }
  const orders = await catalog.recentOrders(userId, 5);
  return { orders: orders.map(describeOrder) };
}

// Only what the customer needs to know: no address or phone number
function describeOrder(order: Order): unknown {
  return {
    code: order.code,
    status: order.status,
    statusMeaning: ORDER_STATUSES_TEXT[order.status],
    placedAt: order.createdAt.toISOString(),
    total: Number(order.total),
    shippingFee: Number(order.shippingFee),
    paymentMethod: order.paymentMethod,
    items: (order.items ?? []).map((item) => ({
      product: item.productName,
      version: item.variantName,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
    })),
    page: `/tai-khoan/don-hang/${order.code}`,
  };
}

// ---------------------------------------------------------------- Input checks
// Claude follows the schemas very well, but tool inputs are still model output:
// check every value before it reaches the database.

function asObject(input: unknown): Record<string, unknown> {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new ToolInputError('The tool input must be a JSON object');
  }
  return input as Record<string, unknown>;
}

function text(args: Record<string, unknown>, key: string): string | undefined {
  const value = args[key];
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string')
    throw new ToolInputError(`${key} must be a string`);
  return value.slice(0, 200);
}

function integer(
  args: Record<string, unknown>,
  key: string,
): number | undefined {
  const value = args[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new ToolInputError(`${key} must be a positive number`);
  }
  return Math.round(value);
}
