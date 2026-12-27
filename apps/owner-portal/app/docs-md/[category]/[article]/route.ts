import { articleMarkdown } from "@/lib/docs/build";
import { getArticle } from "@/lib/docs/content";

export const revalidate = 300;

/** /docs/<category>/<article>.md (rewritten here): the article as clean Markdown. */
export async function GET(_req: Request, { params }: { params: Promise<{ category: string; article: string }> }) {
  const { category, article } = await params;
  const found = await getArticle(`${category}/${article}`);
  if (!found) return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain" } });
  return new Response(articleMarkdown(found.article), { headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
