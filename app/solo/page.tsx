import type { Challenge } from "@/features/challenges/challenge";
import { DividerMarquee } from "@/components/DividerMarquee";
import { challenges } from "@/features/challenges/catalog";
import { ChallengeCard } from "@/features/challenges/ChallengeCard";

function ChallengeSection({ title, items = [] }: { title: string; items?: Challenge[] }) {
  const emptySlots = items.length === 0 ? 3 : (3 - items.length % 3) % 3;

  return (
    <section>
      <h2 className="mb-4 text-2xl font-semibold text-heading">{title}</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {items.map((challenge) => <ChallengeCard key={challenge.id} challenge={challenge} />)}
        {Array.from({ length: emptySlots }, (_, index) => (
          <p
            key={index}
            aria-hidden={index > 0}
            className={`aspect-square place-items-center rounded-lg border border-dashed border-panel-border bg-panel p-4 text-center font-mono text-sm text-muted sm:grid ${
              items.length === 0 && index === 0 ? "grid" : "hidden"
            }`}
          >
            Nothing to see here...
          </p>
        ))}
      </div>
    </section>
  );
}

export default function Solo() {
  return (
    <div className="mx-auto max-w-5xl space-y-12 px-5 py-10 sm:px-8 sm:py-14">
      <h1 className="sr-only">Solo challenges</h1>
      <ChallengeSection title="Getting Started" items={challenges} />
      <DividerMarquee />
      <ChallengeSection title="Browse Community Challenges" />
    </div>
  );
}
