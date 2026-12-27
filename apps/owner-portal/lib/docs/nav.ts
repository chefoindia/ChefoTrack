import { CATEGORIES } from "./categories";
import type { DocArticle } from "./types";

/** Sidebar tree: categories in order, each with its articles. Empty categories are left out. */
export function navGroups(all: DocArticle[]) {
  return CATEGORIES.map((c) => ({
    key: c.key,
    title: c.title,
    items: all.filter((a) => a.category === c.key).map((a) => ({ slug: a.slug, title: a.title, status: a.status })),
  })).filter((g) => g.items.length);
}

/** <script type="application/ld+json"> body; "<" escaped so text can never close the tag. */
export const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
