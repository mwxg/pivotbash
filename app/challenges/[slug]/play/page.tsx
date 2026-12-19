import { notFound } from "next/navigation";
import { getChallengeBySlug } from "@/features/challenges/catalog";
import { ChallengePlayer } from "@/features/challenges/ChallengePlayer";

export default async function Play({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const challenge = getChallengeBySlug(slug);
  if (!challenge) notFound();

  return <ChallengePlayer key={challenge.id} challenge={challenge} />;
}
