import { DividerMarquee } from "@/components/DividerMarquee";

export const metadata = { title: "PivotBash docs" };

type ReferenceGroupProps = {
  title: string;
  entries: [string, string][];
};

function ReferenceGroup({ title, entries }: ReferenceGroupProps) {
  return (
    <section className="mt-8">
      <h3 className="font-sans text-xl font-semibold text-heading">{title}</h3>
      <dl className="mt-3 divide-y divide-divider">
        {entries.map(([term, meaning]) => (
          <div key={term} className="grid grid-cols-[minmax(0,36%)_1fr] items-baseline gap-3 py-2.5 sm:grid-cols-[13rem_1fr]">
            <dt className="font-semibold text-accent [overflow-wrap:anywhere]">{term}</dt>
            <dd>{meaning}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function Docs() {
  return (
    <article className="mx-auto max-w-4xl px-5 py-12 text-left font-mono text-sm leading-6 sm:px-10 sm:py-16 sm:text-base sm:leading-7">
      <header>
        <h1 className="font-sans text-5xl font-bold tracking-tight text-heading sm:text-6xl">PivotBash</h1>
        <p className="mt-4">
          PivotBash is a spreadsheet game where you race the clock to solve Excel-style challenges.
          Try a timed challenge in Solo or practice at your own pace in Sandbox.
        </p>
      </header>

      <div className="my-8">
        <DividerMarquee />
      </div>

      <section>
        <h2 className="font-sans text-3xl font-semibold text-heading">Formula editing</h2>
        <p className="mt-2">
          Build a formula in a cell or the formula bar. While pointing, you can switch between
          the mouse and keyboard. Type an operator or a comma to finish the current reference
          and start another.
        </p>
        <ReferenceGroup
          title="Editing modes"
          entries={[
            ["Ready", "Navigate the worksheet and select cells."],
            ["Enter", "Start typing to replace the contents of the active cell."],
            ["Edit", "Press F2 or click the formula bar to edit text. Arrow keys move the cursor and Shift + Arrow selects text."],
            ["Point", "Choose a reference with the mouse or arrow keys."],
          ]}
        />
        <ReferenceGroup
          title="Worksheet highlights"
          entries={[
            ["Colored outlines", "While you edit a formula, the worksheet outlines and lightly shades each referenced cell or range. The highlights disappear when you confirm or cancel the edit."],
            ["Active reference", "In Point mode, a thicker outline and stronger tint mark the reference you’re adjusting. Its tint takes priority where ranges overlap."],
            ["Repeated references", "The same cell or range keeps one color, even if you change its locks or reverse its endpoints. Colors repeat after eight distinct references."],
          ]}
        />
        <ReferenceGroup
          title="Keyboard controls"
          entries={[
            ["Arrow keys", "In Enter mode, press an arrow after =, an operator, an opening parenthesis, a comma, or a colon to pick a cell next to the one you’re editing."],
            ["Arrow keys in Point mode", "Move the reference one cell. If you selected a range, move from its last endpoint and return to a single cell."],
            ["Shift + Arrow", "In Point mode, keep the first cell fixed and move the other end of the range."],
            ["F2", "Stop pointing and edit the formula text."],
            ["F4", "Cycle the locks on the pointed reference, the selected address or range, or the address at the text cursor."],
            ["Enter", "Confirm the formula and move down, even when suggestions are open. Hold Shift to move up."],
            ["Tab", "Accept the highlighted function. With suggestions closed, confirm the formula and move right. Shift + Tab confirms and moves left."],
            ["Esc", "Dismiss suggestions first. With suggestions closed, discard the edit and restore the original cell contents."],
          ]}
        />
        <ReferenceGroup
          title="Mouse controls"
          entries={[
            ["Click a cell", "Insert its address after =, an operator, an opening parenthesis, or a comma."],
            ["Drag across cells", "Insert a range in either direction."],
            ["Shift+Click", "While pointing, extend or shrink the range from the first cell you picked. Keep dragging to adjust the endpoint."],
            ["Replace a reference", "After releasing the mouse, click or drag again without Shift to replace the active reference."],
          ]}
        />
        <ReferenceGroup
          title="Reference locking"
          entries={[
            ["F4 cycle", "A1 → $A$1 → A$1 → $A1 → A1. Each press changes which parts stay fixed when you copy or fill a formula."],
            ["A1 · Relative", "Both the column and row adjust."],
            ["$A$1 · Absolute", "Both the column and row stay fixed."],
            ["A$1 · Mixed", "The row stays fixed and the column adjusts."],
            ["$A1 · Mixed", "The column stays fixed and the row adjusts."],
            ["Ranges", "Select the whole range to cycle both addresses independently. Place the text cursor in one address to change only that end."],
            ["Point mode", "F4 changes the part you picked. Arrow keys, Shift + Arrow and Shift+Click keep its locks. A new click without Shift starts a relative reference."],
          ]}
        />
      </section>

      <div className="my-8">
        <DividerMarquee />
      </div>

      <section>
        <h2 className="font-sans text-3xl font-semibold text-heading">Functions</h2>
        <p className="mt-2">
          Start a formula with = and separate arguments with commas. For example, =SUM(A1:A5,10)
          adds 10 to the total of cells A1 through A5.
        </p>
        <ReferenceGroup
          title="Function autocomplete"
          entries={[
            ["Find a function", "Start typing a function name in a formula, either in the cell or in the formula bar. Suggestions narrow as you type and ignore capitalization."],
            ["↑ or ↓", "Highlight a suggestion to read its description. Moving past either end wraps around the list."],
            ["Tab or click", "Press Tab to insert the highlighted function, or click a suggestion. The cursor moves inside the opening parenthesis so you can enter arguments."],
            ["Enter", "Commit the current draft without accepting a suggestion."],
            ["Esc", "Close the list and keep editing. Press Esc again to cancel the edit."],
          ]}
        />
        <ReferenceGroup
          title="Math functions"
          entries={[
            ["SUM", "Adds numbers and skips blanks, text, and booleans in referenced cells."],
          ]}
        />
        <ReferenceGroup
          title="Statistical functions"
          entries={[
            ["AVERAGE", "Returns the arithmetic mean. Zero counts toward the average, but blank cells are skipped."],
            ["MIN", "Returns the smallest number."],
            ["MAX", "Returns the largest number."],
            ["COUNT", "Counts numeric values, including zero. Numbers stored as text are skipped."],
            ["COUNTA", "Counts nonempty values, including text, booleans, and errors."],
          ]}
        />
      </section>

      <div className="my-8">
        <DividerMarquee />
      </div>

      <section>
        <h2 className="font-sans text-3xl font-semibold text-heading">Keyboard shortcuts</h2>
        <p className="mt-2">Use these navigation shortcuts when no cell is being edited.</p>
        <ReferenceGroup
          title="Navigation and selection"
          entries={[
            ["Arrow keys", "Move one cell in the chosen direction."],
            ["Shift + Arrow", "Extend or shrink the selection by one cell."],
            ["Ctrl + Space", "Select the entire column."],
            ["Shift + Space", "Select the entire row."],
            ["Ctrl + A", "Select the entire worksheet."],
          ]}
        />
        <ReferenceGroup
          title="Editing"
          entries={[
            ["F2", "Edit the active cell in place."],
            ["F4", "Cycle reference locks while editing a formula."],
            ["Ctrl + F2", "Move the cursor to the end of the formula bar."],
            ["Enter", "Confirm the edit and move down. Hold Shift to move up."],
            ["Tab", "Accept a function suggestion if the list is open. Otherwise, confirm the edit and move right. Shift + Tab confirms and moves left."],
            ["Esc", "Dismiss the suggestion list if open. Otherwise, cancel the current edit."],
            ["Delete", "Clear the contents of the selected cells."],
          ]}
        />
        <ReferenceGroup
          title="Clipboard and fill"
          entries={[
            ["Ctrl + C", "Copy the selection."],
            ["Ctrl + X", "Cut the selection to move it when you paste."],
            ["Ctrl + V", "Paste starting at the active cell."],
            ["Ctrl + D", "Fill down from the top row of the selection. For a single row, use the row above."],
            ["Ctrl + R", "Fill right from the leftmost column. For a single column, use the column to its left."],
          ]}
        />
      </section>

      <div className="my-8">
        <DividerMarquee />
      </div>

      <section>
        <h2 className="font-sans text-3xl font-semibold text-heading">Errors</h2>
        <p className="mt-2">
          Select the cell and check its formula in the formula bar. If a referenced cell shows
          the same error, start there.
        </p>
        <ReferenceGroup
          title="Formulas and references"
          entries={[
            ["#NAME?", "PivotBash doesn’t recognize a function. Check its spelling and the list of supported functions above."],
            ["#VALUE!", "Check for missing parentheses, the wrong number of arguments, or text used in arithmetic."],
            ["#REF!", "A reference is invalid. Check whether copying or filling moved a reference outside the worksheet."],
            ["#CIRC!", "A formula depends on itself, directly or through other cells. Check whether a range includes the cell containing the formula."],
          ]}
        />
        <ReferenceGroup
          title="Calculations and missing values"
          entries={[
            ["#DIV/0!", "The divisor is zero or blank. AVERAGE also returns this error when it finds no numbers."],
            ["#NUM!", "The result is too large or undefined. For example, =0^0 returns this error."],
            ["#N/A", "A value is unavailable. Check for an explicit =#N/A in the source cells."],
          ]}
        />
      </section>
    </article>
  );
}
