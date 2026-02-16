import type { SQL } from "drizzle-orm";

export type FilterOperator =
  | "_eq"
  | "_neq"
  | "_gt"
  | "_gte"
  | "_lt"
  | "_lte"
  | "_in"
  | "_nin"
  | "_null"
  | "_contains"
  | "_starts_with"
  | "_ends_with";

export type FieldFilter = Partial<Record<FilterOperator, string>>;

export type FilterInput = {
  [key: string]: FieldFilter | FilterInput[] | undefined;
  _and?: FilterInput[];
  _or?: FilterInput[];
};

export interface ParseQueryOptions {
  maxLimit?: number;
  defaultLimit?: number;
  defaultPage?: number;
}

export interface ParsedQuery {
  where: SQL | undefined;
  orderBy: SQL[];
  limit: number;
  offset: number;
  meta: { page: number; limit: number };
}
