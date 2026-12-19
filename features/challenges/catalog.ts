import type { Challenge } from "./challenge";
import { copyAndPaste } from "./data/copy-and-paste";

export const challenges: Challenge[] = [copyAndPaste];

export function getChallengeBySlug(slug: string) {
  return challenges.find((challenge) => challenge.slug === slug);
}
