"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { RequirePerm } from "@/components/shell/guard";
import { SopEditor } from "@/components/sops/sop-editor";
import { PageHeader } from "@/components/ui/card";

export default function NewSopPage() {
  const router = useRouter();
  const qc = useQueryClient();
  return (
    <RequirePerm roles={["company_owner", "company_admin"]} what="writing SOPs">
      <div className="mx-auto max-w-4xl">
        <Link href="/sops" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
          <ArrowLeft className="size-4" /> SOPs
        </Link>
        <PageHeader title="New SOP" description="Save it as a draft while you work on it. Publishing sends it to the employees it is addressed to." />
        <SopEditor
          sop={null}
          onCancel={() => router.push("/sops")}
          onSaved={(s) => {
            qc.invalidateQueries({ queryKey: ["sops"] });
            router.replace(`/sops/${s._id}`);
          }}
        />
      </div>
    </RequirePerm>
  );
}
