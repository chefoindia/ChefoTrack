/** One documentation article, from a Markdown file or published from the docs editor. */
export interface DocArticle {
  id: string;
  title: string;
  slug: string;
  category: string;
  order: number;
  description: string;
  audience: string[];
  module: string;
  permissions: string[];
  status: "available" | "in_development" | "planned";
  keywords: string[];
  related: string[];
  /** Date the content was last checked against the product (YYYY-MM-DD), or null. */
  reviewed: string | null;
  /** When the content itself last changed (ISO). */
  updated: string;
  body: string;
  source: "repo" | "editor";
  version: number | null;
  author: string;
  reviewer: string;
}

export interface TocItem {
  id: string;
  text: string;
  depth: 2 | 3;
}

export interface Faq {
  q: string;
  a: string;
}
