import { MoveLeft, Play } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonStyles } from "@/components/buttonStyles";
import { getChallengeBySlug } from "@/features/challenges/catalog";
import { ValidationRanges } from "@/features/challenges/ValidationRanges";
import { WorkbookPreview } from "@/features/spreadsheet/WorkbookPreview";

export default async function ChallengeOverview({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const challenge = getChallengeBySlug(slug);
  if (!challenge) notFound();

  return (
    <>
      <Link href="/solo" className={`${buttonStyles.secondary} m-2 gap-2`}>
        <MoveLeft size={18} aria-hidden="true" />
        Back to Solo
      </Link>
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 px-5 py-8 sm:px-8 lg:grid-cols-[2fr_3fr] lg:gap-14 lg:py-12">
        <div className="min-w-0 space-y-6">
          <h1 className="text-3xl font-bold text-heading">{challenge.title}</h1>
          <p className="font-mono text-sm text-muted">
            By {challenge.creator} · Recommended time {challenge.recommendedTime}s
          </p>
          <p className="font-mono text-xl">{challenge.instructions}</p>
          {challenge.description && <p className="text-sm text-muted">{challenge.description}</p>}
          <ValidationRanges ranges={challenge.validation?.ranges} />
          <Link href={`/challenges/${slug}/play`} className={`${buttonStyles.primary} gap-2`}>
            Start
            <Play size={18} aria-hidden="true" />
          </Link>
        </div>
        <WorkbookPreview
          workbook={challenge.startingWorkbook}
          validationRanges={challenge.validation?.ranges}
          label="Preview"
        />
      </div>
    </>
  );
}
