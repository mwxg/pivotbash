"use client";

import { MoveLeft, RotateCcw } from "lucide-react";
import Link from "next/link";
import { buttonStyles } from "@/components/buttonStyles";
import { useEffect, useRef, useState, type RefObject } from "react";
import { haveSameWorkbookValues } from "../spreadsheet/compare-workbooks";
import { WorkbookEditor } from "../spreadsheet/WorkbookEditor";
import type { Workbook } from "../spreadsheet/workbook";
import type { Challenge } from "./challenge";

function Timer({ startedAt }: { startedAt: RefObject<number> }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setElapsed(performance.now() - startedAt.current);
    }, 100);
    return () => window.clearInterval(interval);
  }, [startedAt]);

  return <span className="font-mono">{(elapsed / 1000).toFixed(1)}s</span>;
}

export function ChallengePlayer({ challenge }: { challenge: Challenge }) {
  const [attempt, setAttempt] = useState(0);
  const [workbook, setWorkbook] = useState(challenge.startingWorkbook);
  const [finishTime, setFinishTime] = useState<number | null>(null);
  const [unsolvedFlash, setUnsolvedFlash] = useState(0);
  const startedAt = useRef(0);

  useEffect(() => {
    startedAt.current = performance.now();
  }, [attempt]);

  function checkAnswer(updated: Workbook) {
    if (haveSameWorkbookValues(updated, challenge.answerWorkbook)) {
      setUnsolvedFlash(0);
      setFinishTime(performance.now() - startedAt.current);
      return;
    }
    setUnsolvedFlash((current) => current + 1);
  }

  function playAgain() {
    setWorkbook(challenge.startingWorkbook);
    setFinishTime(null);
    setAttempt((current) => current + 1);
  }

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-heading">{challenge.title}</h1>
          <p className="font-mono">{challenge.instructions}</p>
          {finishTime === null && <p className="mt-1 text-sm text-muted">Ctrl+S to submit</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {finishTime === null ? (
            <>
              <Timer key={attempt} startedAt={startedAt} />
              <Link
                href={`/challenges/${challenge.slug}`}
                className={buttonStyles.secondary}
                aria-label="Restart"
                title="Restart"
              >
                <RotateCcw aria-hidden="true" />
              </Link>
            </>
          ) : (
            <button
              type="button"
              onClick={playAgain}
              className={buttonStyles.secondary}
              aria-label="Play again"
              title="Play again"
            >
              <RotateCcw aria-hidden="true" />
            </button>
          )}
          <Link href="/solo" className={`${buttonStyles.secondary} gap-2`}>
            <MoveLeft size={18} aria-hidden="true" />
            Back to Solo
          </Link>
        </div>
      </div>
      {finishTime === null ? (
        <>
          <WorkbookEditor
            key={attempt}
            workbook={workbook}
            onWorkbookChange={setWorkbook}
            onSave={checkAnswer}
            autoFocus
          />
          <div role="status" className="pointer-events-none fixed inset-0 z-50 grid place-items-center">
            {unsolvedFlash > 0 && (
              <strong
                key={unsolvedFlash}
                className="animate-unsolved rounded-lg bg-transparent px-6 py-3 text-5xl text-unsolved"
                onAnimationEnd={() => setUnsolvedFlash(0)}
              >
                Unsolved
              </strong>
            )}
          </div>
        </>
      ) : (
        <div role="status" className="rounded-lg border border-panel-border bg-panel py-12 text-center">
          <h2 className="text-2xl font-semibold text-accent">Challenge complete</h2>
          <p className="mt-3 font-mono text-muted">
            Your time {(finishTime / 1000).toFixed(2)}s · Recommended time {challenge.recommendedTime}s
          </p>
        </div>
      )}
    </div>
  );
}
