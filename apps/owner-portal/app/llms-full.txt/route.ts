import { llmsFullTxt } from "@/lib/docs/build";

export const revalidate = 300;

export async function GET() {
  return new Response(await llmsFullTxt(), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
