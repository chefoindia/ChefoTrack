import { searchIndex } from "@/lib/docs/build";

export const revalidate = 300;

/** The browser search index (titles, headings, keywords and plain text of every article). */
export async function GET() {
  return Response.json(await searchIndex(), { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=86400" } });
}
