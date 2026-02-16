import {
  eq,
  ne,
  gt,
  gte,
  lt,
  lte,
  inArray,
  notInArray,
  isNull,
  isNotNull,
  like,
  and,
  or,
  asc,
  desc,
  type SQL,
  type Column,
} from "drizzle-orm";
import type { FieldFilter, FilterInput, FilterOperator } from "./types.js";

const MAX_FILTER_DEPTH = 2;

export function escapeLikePattern(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

function buildCondition(
  column: Column,
  operator: FilterOperator,
  value: string,
): SQL | undefined {
  switch (operator) {
    case "_eq":
      return eq(column, value);
    case "_neq":
      return ne(column, value);
    case "_gt":
      return gt(column, value);
    case "_gte":
      return gte(column, value);
    case "_lt":
      return lt(column, value);
    case "_lte":
      return lte(column, value);
    case "_in":
      return inArray(
        column,
        value.split(",").map((v) => v.trim()),
      );
    case "_nin":
      return notInArray(
        column,
        value.split(",").map((v) => v.trim()),
      );
    case "_null":
      return value === "true" ? isNull(column) : isNotNull(column);
    case "_contains":
      return like(column, `%${escapeLikePattern(value)}%`);
    case "_starts_with":
      return like(column, `${escapeLikePattern(value)}%`);
    case "_ends_with":
      return like(column, `%${escapeLikePattern(value)}`);
    default:
      return undefined;
  }
}

export function buildWhere(
  columns: Record<string, Column>,
  filter: FilterInput,
  depth = 0,
): SQL | undefined {
  if (depth > MAX_FILTER_DEPTH) return undefined;

  const conditions: SQL[] = [];

  for (const [key, value] of Object.entries(filter)) {
    if (value === undefined) continue;

    if (key === "_and" && Array.isArray(value)) {
      const nested = (value as FilterInput[])
        .map((f) => buildWhere(columns, f, depth + 1))
        .filter((c): c is SQL => c !== undefined);
      if (nested.length > 0) {
        conditions.push(and(...nested)!);
      }
      continue;
    }

    if (key === "_or" && Array.isArray(value)) {
      const nested = (value as FilterInput[])
        .map((f) => buildWhere(columns, f, depth + 1))
        .filter((c): c is SQL => c !== undefined);
      if (nested.length > 0) {
        conditions.push(or(...nested)!);
      }
      continue;
    }

    const column = columns[key];
    if (!column) continue;

    const fieldFilter = value as FieldFilter;
    for (const [op, opValue] of Object.entries(fieldFilter)) {
      if (typeof opValue !== "string") continue;
      const condition = buildCondition(
        column,
        op as FilterOperator,
        opValue,
      );
      if (condition) {
        conditions.push(condition);
      }
    }
  }

  if (conditions.length === 0) return undefined;
  if (conditions.length === 1) return conditions[0];
  return and(...conditions);
}

export function buildOrderBy(
  columns: Record<string, Column>,
  sort: string,
): SQL[] {
  return sort
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((field) => {
      if (field.startsWith("-")) {
        const col = columns[field.slice(1)];
        return col ? desc(col) : undefined;
      }
      const col = columns[field];
      return col ? asc(col) : undefined;
    })
    .filter((s): s is SQL => s !== undefined);
}
