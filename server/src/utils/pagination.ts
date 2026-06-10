import { PageMeta } from './apiResponse';

export interface Pagination {
  page: number;
  limit: number;
  skip: number;
  take: number;
}

export const getPagination = (query: Record<string, unknown>): Pagination => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  return { page, limit, skip: (page - 1) * limit, take: limit };
};

export const buildMeta = (total: number, page: number, limit: number): PageMeta => ({
  total,
  page,
  limit,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});
