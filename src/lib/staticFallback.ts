import type { Book } from '../types';
import { readStorage, writeStorage } from './api';

const STORAGE_KEY = 'honviet_static_state_v1';

export const SAMPLE_BOOKS: Book[] = [
  {
    id: 1,
    title: 'Lịch Sử Văn Minh Việt Nam',
    author: 'Nhiều tác giả',
    isbn: '978-604-0001-01-1',
    category: 'Lịch sử',
    price: 128000,
    originalPrice: 160000,
    stock: 25,
    description: 'Tuyển tập khảo cứu chuyên sâu về văn hóa, đời sống và lịch sử Việt Nam.',
  },
  {
    id: 2,
    title: 'Tư Duy Phản Biện & Khoa Học Dữ Liệu',
    author: 'Ban Biên Tập Hồn Việt',
    isbn: '978-604-0001-02-8',
    category: 'Khoa học',
    price: 145000,
    originalPrice: 180000,
    stock: 18,
    description: 'Hướng dẫn tiếp cận dữ liệu, lập luận chặt chẽ và giải quyết bài toán thực tế.',
  },
];

interface StaticState {
  books: Book[];
  cart: Array<{ book: Book; quantity: number }>;
  orders: unknown[];
}

function getState(): StaticState {
  return readStorage<StaticState>(STORAGE_KEY, {
    books: SAMPLE_BOOKS,
    cart: [],
    orders: [],
  });
}

function saveState(state: StaticState) {
  writeStorage(STORAGE_KEY, state);
}

export async function handleStaticFallback<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const state = getState();

  // Danh sách sách & chi tiết sách
  if (url.startsWith('/books') && method === 'GET') {
    const matchId = url.match(/^\/books\/(\d+)/);
    if (matchId) {
      const book = state.books.find((b) => b.id === Number(matchId[1])) ?? state.books[0];
      return book as unknown as T;
    }
    return { items: state.books, books: state.books, total: state.books.length } as unknown as T;
  }

  // Giỏ hàng lưu cục bộ trên trình duyệt
  if (url.startsWith('/cart')) {
    if (method === 'GET') {
      return { items: state.cart } as unknown as T;
    }
    if (options.body) {
      const parsed = JSON.parse(String(options.body));
      if (parsed.bookId) {
        const book = state.books.find((b) => b.id === Number(parsed.bookId));
        if (book) {
          const existing = state.cart.find((i) => i.book.id === book.id);
          if (existing) {
            existing.quantity += Number(parsed.quantity || 1);
          } else {
            state.cart.push({ book, quantity: Number(parsed.quantity || 1) });
          }
          saveState(state);
        }
      }
    }
    return { items: state.cart } as unknown as T;
  }

  // Đặt hàng lưu tạm trên trình duyệt
  if (url.startsWith('/orders')) {
    if (method === 'POST' && options.body) {
      const order = {
        id: Date.now(),
        createdAt: new Date().toISOString(),
        status: 'Đã ghi nhận (chế độ tĩnh)',
        ...JSON.parse(String(options.body)),
      };
      state.orders.unshift(order);
      state.cart = [];
      saveState(state);
      return order as unknown as T;
    }
    return { items: state.orders, orders: state.orders } as unknown as T;
  }

  // Các endpoint khác ở bản tĩnh trả về rỗng an toàn thay vì làm crash trang
  return { ok: true, items: [] } as unknown as T;
}
