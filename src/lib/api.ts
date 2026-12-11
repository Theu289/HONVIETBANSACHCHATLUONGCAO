import type { Book } from '../types';
import { handleStaticFallback } from './staticFallback';

function getViteApiUrl(): string | undefined {
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return import.meta.env.VITE_API_URL as string | undefined;
  }
  return undefined;
}

const configuredApiUrl = getViteApiUrl();
const API_BASE = configuredApiUrl?.replace(/\/+$/, '') || '/api';

const isStaticGithubPages =
  typeof window !== 'undefined' && window.location.hostname.endsWith('github.io');

export async function api<T>(url: string, options: RequestInit = {}): Promise<T> {
  const normalizedUrl = url.startsWith('/') ? url : `/${url}`;

  if (isStaticGithubPages && !configuredApiUrl) {
    return handleStaticFallback<T>(normalizedUrl, options);
  }

  try {
    const response = await fetch(`${API_BASE}${normalizedUrl}`, {
      ...options,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });

    let data: unknown;
    try {
      data = await response.json();
    } catch {
      if (isStaticGithubPages) {
        return handleStaticFallback<T>(normalizedUrl, options);
      }
      throw new Error('Máy chủ trả về phản hồi không hợp lệ.');
    }

    const record = (data && typeof data === 'object' ? data : {}) as { message?: string };
    if (!response.ok) {
      throw new Error(record.message || 'Không thể kết nối. Vui lòng thử lại.');
    }
    return data as T;
  } catch (err) {
    if (isStaticGithubPages) {
      return handleStaticFallback<T>(normalizedUrl, options);
    }
    throw err instanceof Error ? err : new Error('Không thể kết nối. Vui lòng thử lại.');
  }
}

export const money = (value: number) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value);

export const dateTime = (value: string) =>
  new Date(value).toLocaleString('vi-VN', {
    timeZone: 'Asia/Bangkok',
    dateStyle: 'short',
    timeStyle: 'short',
  });

export const discount = (book: { price: number; originalPrice: number }) =>
  Math.max(0, Math.round((1 - book.price / book.originalPrice) * 100));

export const purchaseLimit = (book: Book) =>
  Math.min(20, book.stock, book.flashSale?.remaining ?? 20);

export function readStorage<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* App still works when browser storage is disabled. */
  }
}
