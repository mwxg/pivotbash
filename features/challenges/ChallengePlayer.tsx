"use client";

import { MoveLeft, RotateCcw, X } from "lucide-react";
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
  const [resultsVisible, setResultsVisible] = useState(false);
  const [unsolvedFlash, setUnsolvedFlash] = useState(0);
  const startedAt = useRef(0);

  useEffect(() => {
    startedAt.current = performance.now();
  }, [attempt]);

  function checkAnswer(updated: Workbook) {
    if (haveSameWorkbookValues(updated, challenge.answerWorkbook)) {
      setUnsolvedFlash(0);
      setFinishTime(performance.now() - startedAt.current);
      setWorkbook({ ...updated, editable: false });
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

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-heading">{challenge.title}</h1>
          <p className="font-mono">{challenge.instructions}</p>
          {finishTime === null && <p className="mt-1 text-sm text-muted">Ctrl+S to submit</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {finishTime === null && <Timer key={attempt} startedAt={startedAt} />}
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
        </div>
      </div>
      <WorkbookEditor
        key={attempt}
        workbook={workbook}
        onWorkbookChange={setWorkbook}
        onSave={checkAnswer}
        autoFocus
      />
      <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-4">
        <div role="status" className="col-start-1 row-start-1">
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
        {resultsVisible && finishTime !== null && (
          <section className="pointer-events-auto relative col-start-1 row-start-1 rounded-lg border border-panel-border bg-panel px-8 py-12 text-center shadow-lg motion-safe:animate-completion">
            <button
              type="button"
              aria-label="Close challenge results"
              onClick={() => setResultsVisible(false)}
              className="absolute top-2 right-2 cursor-pointer rounded-md p-2 text-muted hover:bg-button-secondary-hover"
            >
              <X size={20} aria-hidden="true" />
            </button>
            <div role="status">
              <h2 className="text-2xl font-semibold text-accent">Challenge complete</h2>
              <p className="mt-3 font-mono text-muted">
                Your time {(finishTime / 1000).toFixed(2)}s · Recommended time {challenge.recommendedTime}s
              </p>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
