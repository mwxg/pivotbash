import Link from "next/link";
import type { Challenge } from "./challenge";

export function ChallengeCard({ challenge }: { challenge: Challenge }) {
  return (
    <Link
      href={`/challenges/${challenge.slug}`}
      className="flex aspect-square flex-col justify-center gap-3 rounded-lg border border-panel-border p-5 text-center transition-colors hover:border-accent hover:bg-panel focus-visible:outline-accent"
    >
      <h3 className="text-xl font-semibold text-heading lg:text-2xl">{challenge.title}</h3>
      <p className="font-mono text-sm text-muted">By {challenge.creator}</p>
      <p className="mt-2 text-sm text-muted">
        Recommended time
        <span className="block font-mono text-lg font-medium text-accent">{challenge.recommendedTime}s</span>
      </p>
    </Link>
  );
}
