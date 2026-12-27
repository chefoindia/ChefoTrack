import { manifest } from "@/lib/docs/build";

export const revalidate = 300;

export async function GET() {
  return Response.json(await manifest(), { headers: { "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*" } });
}
