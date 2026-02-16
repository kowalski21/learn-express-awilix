import { getTableColumns, type Table } from "drizzle-orm";
import { queryParamsSchema } from "./schema.js";
import { buildWhere, buildOrderBy } from "./filters.js";
import type { ParseQueryOptions, ParsedQuery, FilterInput } from "./types.js";

export type { ParseQueryOptions, ParsedQuery, FilterInput } from "./types.js";
export type { FilterOperator, FieldFilter } from "./types.js";

export function parseQuery<T extends Table>(
  table: T,
  rawQuery: unknown,
  options?: ParseQueryOptions,
): ParsedQuery {
  const { maxLimit = 100, defaultLimit = 20, defaultPage = 1 } = options ?? {};

  const parsed = queryParamsSchema.parse(rawQuery);
  const columns = getTableColumns(table);

  const where = parsed.filter
    ? buildWhere(columns, parsed.filter as FilterInput)
    : undefined;

  const orderBy = parsed.sort ? buildOrderBy(columns, parsed.sort) : [];

  const limit = Math.min(parsed.limit ?? defaultLimit, maxLimit);
  const page = parsed.page ?? defaultPage;
  const offset = (page - 1) * limit;

  return { where, orderBy, limit, offset, meta: { page, limit } };
}
