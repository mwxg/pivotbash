"use client";

import { useEffect, useState } from "react";
import {
  createStartingWorkbook,
  isComplete,
  prompt,
} from "../features/challenges/sort-column-a";
import { sortNumericColumnAscending } from "../features/spreadsheet/workbook";

export default function Home() {
  const [workbook, setWorkbook] = useState(createStartingWorkbook);
  const complete = isComplete(workbook);

  function sortColumnA() {
    setWorkbook((current) => sortNumericColumnAscending(current, 0));
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        event.key === "ArrowUp"
      ) {
        event.preventDefault();
        sortColumnA();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <main>
      <h1>PivotBash</h1>
      <p id="challenge-prompt">{prompt}</p>
      <table aria-labelledby="challenge-prompt">
        <thead>
          <tr>
            <td />
            <th scope="col">A</th>
          </tr>
        </thead>
        <tbody>
          {workbook.cells.map(([value], rowIndex) => (
            <tr key={rowIndex}>
              <th scope="row">{rowIndex + 1}</th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" onClick={sortColumnA} aria-keyshortcuts="Alt+ArrowUp">
        Sort ascending (Alt + ↑)
      </button>
      <p role="status">{complete ? "Challenge complete" : ""}</p>
    </main>
  );
}
