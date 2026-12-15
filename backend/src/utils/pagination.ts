import { z } from "zod";

export const pageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(25),
});

export const paged = <T>(items: T[], page: number, limit: number, total: number) => ({ items, page, limit, total });

/** Escape user text before it goes into a RegExp search. */
export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
