import { z } from "zod/v4";

const fieldFilterSchema = z.record(z.string(), z.string());

const filterInputSchema: z.ZodType<Record<string, unknown>> = z.lazy(() =>
  z.record(
    z.string(),
    z.union([fieldFilterSchema, z.array(filterInputSchema)]),
  ),
);

export const queryParamsSchema = z.object({
  filter: filterInputSchema.optional(),
  sort: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().optional(),
});

export type QueryParams = z.infer<typeof queryParamsSchema>;
