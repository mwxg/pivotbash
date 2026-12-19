import type { ReactNode } from "react";
import { DividerMarquee } from "@/components/DividerMarquee";

function ChallengeSection({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 text-2xl font-semibold text-gray-900">{title}</h2>
      {children ?? (
        <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 py-12 text-center font-mono text-sm text-gray-600">
          Nothing to see here...
        </p>
      )}
    </section>
  );
}

export default function Solo() {
  return (
    <div className="mx-auto max-w-5xl space-y-12 px-5 py-10 sm:px-8 sm:py-14">
      <h1 className="sr-only">Solo challenges</h1>
      <ChallengeSection title="Getting Started" />
      <DividerMarquee />
      <ChallengeSection title="Browse Community Challenges" />
    </div>
  );
}
