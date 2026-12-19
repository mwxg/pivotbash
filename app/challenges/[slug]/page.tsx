import Link from "next/link";
import { notFound } from "next/navigation";
import { getChallengeBySlug } from "@/features/challenges/catalog";

export default async function ChallengeOverview({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const challenge = getChallengeBySlug(slug);
  if (!challenge) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-5 py-12">
      <Link href="/solo" className="text-accent hover:underline">← Solo</Link>
      <h1 className="text-3xl font-bold text-heading">{challenge.title}</h1>
      <p className="font-mono text-sm text-muted">
        By {challenge.creator} · Recommended time {challenge.recommendedTime}s
      </p>
      <p className="font-mono text-xl">{challenge.instructions}</p>
      {challenge.description && <p className="text-sm text-muted">{challenge.description}</p>}
      <Link
        href={`/challenges/${slug}/play`}
        className="inline-block rounded-md bg-accent px-5 py-3 font-medium text-page"
      >
        Start challenge
      </Link>
    </div>
  );
}
