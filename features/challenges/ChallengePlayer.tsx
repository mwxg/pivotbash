"use client";

import { MoveLeft, RotateCcw } from "lucide-react";
import { OverlayCard } from "@/components/OverlayCard";
import Link from "next/link";
import { buttonStyles } from "@/components/buttonStyles";
import { useEffect, useRef, useState, type RefObject } from "react";
import { submitChallenge } from "./challenge-submission";
import { WorkbookEditor } from "../spreadsheet/WorkbookEditor";
import type { PendingEdit, Workbook } from "../spreadsheet/workbook";
import type { Challenge } from "./challenge";
import { ValidationRanges } from "./ValidationRanges";

function Timer({ startedAt }: { startedAt: RefObject<number> }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    let frame: number;
    function tick() {
      setElapsed(performance.now() - startedAt.current);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [startedAt]);

  return <span className="font-mono">{(elapsed / 1000).toFixed(2)}s</span>;
}

export function ChallengePlayer({ challenge }: { challenge: Challenge }) {
  const [attempt, setAttempt] = useState(0);
  const [workbook, setWorkbook] = useState(challenge.startingWorkbook);
  const [finishTime, setFinishTime] = useState<number | null>(null);
  const [resultsVisible, setResultsVisible] = useState(false);
  const [unsolvedFlash, setUnsolvedFlash] = useState(0);
  const startedAt = useRef(0);

  useEffect(() => {
    startedAt.current = performance.now();
  }, [attempt]);

  function checkAnswer(current: Workbook, pending: PendingEdit | null) {
    const result = submitChallenge(current, challenge.answerWorkbook, startedAt.current, pending, challenge.validation);
    setWorkbook(result.workbook);
    if (result.finishTime !== null) {
      setUnsolvedFlash(0);
      setFinishTime(result.finishTime);
      setResultsVisible(true);
      return;
    }
    setUnsolvedFlash((current) => current + 1);
  }

  function restart() {
    setWorkbook(challenge.startingWorkbook);
    setUnsolvedFlash(0);
    setFinishTime(null);
    setResultsVisible(false);
    setAttempt((current) => current + 1);
  }

  const restartLabel = finishTime === null ? "Restart" : "Play again";
  const finalTime = finishTime === null ? null : `${(finishTime / 1000).toFixed(2)}s`;

  return (
    <div className="flex h-dvh flex-col px-4 pt-4 sm:px-6 sm:pt-6">
      <div className="mb-5 flex shrink-0 flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-heading">{challenge.title}</h1>
          <p className="font-mono">{challenge.instructions}</p>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            <ValidationRanges ranges={challenge.validation?.ranges} />
            <p className="text-sm text-muted">Ctrl+S to submit</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {finalTime === null ? (
            <Timer key={attempt} startedAt={startedAt} />
          ) : (
            <span className="font-mono">{finalTime}</span>
          )}
          <button
            type="button"
            onClick={restart}
            className={buttonStyles.secondary}
            aria-label={restartLabel}
            title={restartLabel}
          >
            <RotateCcw aria-hidden="true" />
          </button>
          <Link href={`/challenges/${challenge.slug}`} className={`${buttonStyles.secondary} gap-2`}>
            <MoveLeft size={18} aria-hidden="true" />
            Back to Challenge
          </Link>
          <Link href="/solo" className={`${buttonStyles.secondary} gap-2`}>
            <MoveLeft size={18} aria-hidden="true" />
            Back to Solo
          </Link>
        </div>
      </div>
      <WorkbookEditor
        key={attempt}
        workbook={workbook}
        validationRanges={challenge.validation?.ranges}
        onWorkbookChange={setWorkbook}
        onSave={checkAnswer}
        autoFocus
      />
      <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-4">
        <div role="status" className="col-start-1 row-start-1">
          {unsolvedFlash > 0 && (
            <strong
              key={unsolvedFlash}
              className="animate-unsolved bg-transparent px-6 py-3 text-5xl text-unsolved"
              onAnimationEnd={() => setUnsolvedFlash(0)}
            >
              Unsolved
            </strong>
          )}
        </div>
      </div>
      {resultsVisible && finalTime !== null && (
        <OverlayCard
          header="Challenge complete"
          lines={[
            `Your time: ${finalTime}`,
            `Recommended time: ${challenge.recommendedTime}s`,
          ]}
          closeLabel="Close challenge results"
          onClose={() => setResultsVisible(false)}
        />
      )}
    </div>
  );
}
