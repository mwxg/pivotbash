import Link from "next/link";
import type { Challenge } from "./challenge";

export function ChallengeCard({ challenge }: { challenge: Challenge }) {
  return (
    <Link
      href={`/challenges/${challenge.slug}`}
      className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-panel-border p-5 hover:border-accent"
    >
      <div>
        <h3 className="text-xl font-semibold text-heading">{challenge.title}</h3>
        <p className="mt-1 text-navigation">{challenge.instructions}</p>
        <p className="mt-3 font-mono text-xs text-muted">By {challenge.creator}</p>
      </div>
      <span className="font-mono text-sm text-accent">Recommended time {challenge.recommendedTime}s</span>
    </Link>
  );
}
