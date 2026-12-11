import type { Book, BookPage, CartItem, Category, Customer, Order, OrderReceipt } from '../types';
import { readStorage, writeStorage } from './api';

const STORAGE_KEY = 'honviet_static_state_v2';

export const SAMPLE_BOOKS: Book[] = [
  {
    id: 'book-1',
    sku: 'HV-LS-001',
    slug: 'lich-su-van-minh-viet-nam',
    title: 'Lịch Sử Văn Minh Việt Nam',
    category: 'Lịch sử - Văn hóa',
    author: 'Nhiều tác giả',
    translator: '',
    price: 128000,
    originalPrice: 160000,
    stock: 25,
    image: '',
    description:
      'Tuyển tập khảo cứu chuyên sâu về văn hóa, đời sống, nghệ thuật và tiến trình lịch sử Việt Nam.',
    publisher: 'NXB Tri Thức',
    supplier: 'Hồn Việt Books',
    publicationYear: '2024',
    pages: '420',
    weight: '520g',
    dimensions: '16 x 24 cm',
    format: 'Bìa mềm',
    language: 'Tiếng Việt',
    rating: 4.9,
    reviewCount: 38,
    featured: true,
    active: true,
    sourceUrl: '',
    scrapedAt: null,
    sold: 142,
    flashSale: null,
  },
  {
    id: 'book-2',
    sku: 'HV-KH-002',
    slug: 'tu-duy-phan-bien-va-khoa-hoc-du-lieu',
    title: 'Tư Duy Phản Biện & Khoa Học Dữ Liệu',
    category: 'Khoa học - Công nghệ',
    author: 'Ban Biên Tập Hồn Việt',
    translator: '',
    price: 145000,
    originalPrice: 180000,
    stock: 18,
    image: '',
    description:
      'Hướng dẫn tiếp cận dữ liệu, đặt giả thuyết, kiểm chứng lập luận và trình bày kết quả rõ ràng.',
    publisher: 'NXB Thế Giới',
    supplier: 'Hồn Việt Books',
    publicationYear: '2025',
    pages: '356',
    weight: '460g',
    dimensions: '15.5 x 23.5 cm',
    format: 'Bìa mềm',
    language: 'Tiếng Việt',
    rating: 4.8,
    reviewCount: 24,
    featured: true,
    active: true,
    sourceUrl: '',
    scrapedAt: null,
    sold: 96,
    flashSale: null,
  },
  {
    id: 'book-3',
    sku: 'HV-VH-003',
    slug: 'nhung-trang-van-xuoi-song-nui',
    title: 'Những Trang Văn Xuôi Sông Núi',
    category: 'Văn học Việt Nam',
    author: 'Nguyễn Minh Châu & Tuyển tập',
    translator: '',
    price: 98000,
    originalPrice: 120000,
    stock: 30,
    image: '',
    description:
      'Tuyển chọn truyện ngắn và bút ký giàu chất liệu đời sống, ký ức quê hương và chiều sâu nhân bản.',
    publisher: 'NXB Văn Học',
    supplier: 'Hồn Việt Books',
    publicationYear: '2024',
    pages: '284',
    weight: '340g',
    dimensions: '13 x 20.5 cm',
    format: 'Bìa mềm',
    language: 'Tiếng Việt',
    rating: 4.7,
    reviewCount: 19,
    featured: false,
    active: true,
    sourceUrl: '',
    scrapedAt: null,
    sold: 74,
    flashSale: null,
  },
];

interface StaticState {
  books: Book[];
  cart: CartItem[];
  orders: Order[];
}

function getInitialState(): StaticState {
  return {
    books: SAMPLE_BOOKS,
    cart: [],
    orders: [],
  };
}

function getState(): StaticState {
  const saved = readStorage<StaticState>(STORAGE_KEY, getInitialState());
  return {
    books: Array.isArray(saved.books) && saved.books.length > 0 ? saved.books : SAMPLE_BOOKS,
    cart: Array.isArray(saved.cart) ? saved.cart : [],
    orders: Array.isArray(saved.orders) ? saved.orders : [],
  };
}

function saveState(state: StaticState) {
  writeStorage(STORAGE_KEY, state);
}

function buildCategories(books: Book[]): Category[] {
  const map = new Map<string, number>();
  for (const book of books) {
    if (!book.active) continue;
    const catName = typeof book.category === 'string' ? book.category.trim() : '';
    if (!catName) continue;
    map.set(catName, (map.get(catName) ?? 0) + 1);
  }
  return Array.from(map.entries()).map(([name, count]) => ({
    name,
    count,
    totalCount: count,
    parentName: null,
  }));
}

function parseBody(options: RequestInit): Record<string, unknown> {
  if (!options.body) return {};
  try {
    return JSON.parse(String(options.body)) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function sanitizeFallbackPayload<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== null && item !== undefined)
      .map((item) => sanitizeFallbackPayload(item)) as unknown as T;
  }

  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val === undefined) {
        if (
          key === 'slug' ||
          key === 'name' ||
          key === 'title' ||
          key === 'label' ||
          key === 'code' ||
          key === 'description' ||
          key === 'message' ||
          key === 'reason' ||
          key === 'category' ||
          key === 'author' ||
          key === 'sku'
        ) {
          out[key] = '';
        }
        continue;
      }
      out[key] = sanitizeFallbackPayload(val);
    }
    return out as T;
  }

  return value;
}

export async function handleStaticFallback<T>(url: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const [rawPath, rawQuery = ''] = url.split('?');
  const params = new URLSearchParams(rawQuery);
  const state = getState();

  if (if (rawPath === '/auth/me') return null as T; && method === 'GET') {
    return sanitizeFallbackPayload(buildCategories(state.books)) as unknown as T;
  }

  const bookDetailMatch = rawPath.match(/^\/books\/([^/]+)$/);
  if (bookDetailMatch && method === 'GET') {
    const key = decodeURIComponent(bookDetailMatch[1]);
    const found = state.books.find((b) => b.id === key || b.slug === key) ?? state.books[0];
    return sanitizeFallbackPayload(found) as unknown as T;
  }

  if (rawPath === '/auth/me') return null as T;
  if (rawPath === '/categories' && method === 'GET') {
    const q = (params.get('q') || params.get('search') || '').trim().toLowerCase();
    const category = (params.get('category') || '').trim();
    const page = Math.max(1, Number(params.get('page') || 1));
    const limit = Math.max(1, Number(params.get('limit') || 12));

    let filtered = state.books.filter((b) => b.active);
    if (category && category !== 'Tất cả') {
      filtered = filtered.filter((b) => b.category === category);
    }
    if (q) {
      filtered = filtered.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.sku.toLowerCase().includes(q),
      );
    }

    const total = filtered.length;
    const pages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const items = filtered.slice(start, start + limit);

    const bookPage: BookPage = { items, total, page, pages };
    return sanitizeFallbackPayload(bookPage) as unknown as T;
  }

  if (rawPath.startsWith('/cart')) {
    const body = parseBody(options);
    if (method === 'GET') {
      return sanitizeFallbackPayload(state.cart) as unknown as T;
    }
    if (method === 'POST' || method === 'PUT') {
      const bookId = String(body.bookId ?? body.id ?? '');
      const quantity = Math.max(1, Number(body.quantity ?? 1));
      const book = state.books.find((b) => b.id === bookId);
      if (book) {
        const existingIndex = state.cart.findIndex((item) => item.book.id === book.id);
        if (existingIndex >= 0) {
          state.cart[existingIndex] = {
            ...state.cart[existingIndex],
            quantity: method === 'PUT' ? quantity : state.cart[existingIndex].quantity + quantity,
            selected: body.selected !== undefined ? Boolean(body.selected) : true,
          };
        } else {
          state.cart.push({ book, quantity, selected: true });
        }
        saveState(state);
      }
      return sanitizeFallbackPayload(state.cart) as unknown as T;
    }
    if (method === 'DELETE') {
      const bookIdMatch = rawPath.match(/^\/cart\/([^/]+)$/);
      const targetId = bookIdMatch ? decodeURIComponent(bookIdMatch[1]) : String(body.bookId ?? '');
      if (targetId) {
        state.cart = state.cart.filter((item) => item.book.id !== targetId);
      } else {
        state.cart = [];
      }
      saveState(state);
      return sanitizeFallbackPayload(state.cart) as unknown as T;
    }
  }

  if (rawPath.startsWith('/orders')) {
    const body = parseBody(options);
    if (method === 'GET') {
      return sanitizeFallbackPayload(state.orders) as unknown as T;
    }
    if (method === 'POST') {
      const now = new Date().toISOString();
      const itemsFromCart = state.cart.map((c) => ({
        bookId: c.book.id,
        title: c.book.title,
        image: c.book.displayImage || c.book.image,
        price: c.book.price,
        quantity: c.quantity,
      }));
      const subtotal = itemsFromCart.reduce((sum, i) => sum + i.price * i.quantity, 0);
      const shipping = Number(body.shipping ?? 0);
      const discountAmt = Number(body.discount ?? 0);
      const total = Math.max(0, subtotal + shipping - discountAmt);

      const defaultCustomer: Customer = {
        name: 'Khách hàng tĩnh',
        phone: '',
        email: '',
        address: '',
        city: '',
      };

      const order: Order = {
        id: `HV-${Date.now()}`,
        customer:
          body.customer && typeof body.customer === 'object'
            ? { ...defaultCustomer, ...(body.customer as Partial<Customer>) }
            : defaultCustomer,
        items: itemsFromCart,
        subtotal,
        shipping,
        total,
        discount: discountAmt,
        couponCode: (body.couponCode as string | null) ?? null,
        delivery: (body.delivery as Order['delivery']) ?? null,
        status: 'pending',
        note: String(body.note ?? 'Đơn lưu tạm trên trình duyệt (GitHub Pages)'),
        created_at: now,
        updated_at: now,
        user_id: null,
        timeline: [{ type: 'status', status: 'pending', at: now }],
      };

      state.orders.unshift(order);
      state.cart = [];
      saveState(state);

      const receipt: OrderReceipt = {
        order,
        accessToken: 'static-demo-token',
        repeated: false,
      };
      return sanitizeFallbackPayload(receipt) as unknown as T;
    }
  }

  return sanitizeFallbackPayload([] as unknown as T);
}
