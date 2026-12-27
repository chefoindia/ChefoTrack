import { jsonIndex } from "@/lib/docs/build";

export const revalidate = 300;

/** Every article with its URL, category, audience, feature status and review date. */
export async function GET() {
  return Response.json(await jsonIndex(), { headers: { "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*" } });
}
