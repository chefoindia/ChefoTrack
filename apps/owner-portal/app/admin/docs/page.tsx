import fs from "node:fs";
import path from "node:path";
import { DocsAdmin } from "@/components/docs/admin";
import { DOCS_ROOT, repoArticles } from "@/lib/docs/content";

/* ChefoTech's docs editor. The Markdown files shipped with the portal are passed in so
   the editor can list them, open one as the starting point for an edit, and check links. */
export default function DocsAdminPage() {
  const dir = path.join(DOCS_ROOT, "_coverage");
  const coverage = fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((f) => f.endsWith(".md"))
        .sort()
        .map((f) => ({ name: f.replace(/\.md$/, ""), body: fs.readFileSync(path.join(dir, f), "utf8") }))
    : [];
  return <DocsAdmin files={repoArticles()} coverage={coverage} />;
}
