import type { Product } from '@/types/marketplace';
import { seedProducts, seedTestimonials } from '@/data/seedData';
import { formatUZS } from '@/lib/format';

export type { Product };
export const products = seedProducts;
export const testimonials = seedTestimonials;
export const fmt = (n: number) => formatUZS(n, 'uz');

export const bestSeller = (list: Product[]) =>
  list.reduce((a, b) => (b.sales > a.sales ? b : a), list[0]);

export const mostViewed = (list: Product[]) =>
  list.reduce((a, b) => (b.views > a.views ? b : a), list[0]);

export const newest = (list: Product[]) =>
  list.reduce((a, b) => (b.addedAt > a.addedAt ? b : a), list[0]);
