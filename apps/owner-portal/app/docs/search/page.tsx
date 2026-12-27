import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchResults } from "@/components/docs/search-results";

export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };

export default function SearchPage() {
  return (
    <main id="doc-main" className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Suspense>
        <SearchResults />
      </Suspense>
    </main>
  );
}
