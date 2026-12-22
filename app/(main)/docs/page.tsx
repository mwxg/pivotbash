import Link from "next/link";
import { DividerMarquee } from "@/components/DividerMarquee";
import { DocsPage, ReferenceGroup } from "./DocsPage";

export const metadata = { title: "PivotBash docs" };

export default function Docs() {
  return (
    <DocsPage current="Overview">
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
          title="Comparison operators"
          entries={[
            ["=", 'Equal to. In =A1="Paid", the first = starts the formula and the second compares the values. Text comparisons ignore capitalization.'],
            ["<>", 'Not equal to. =A1<>"" returns FALSE for a blank cell or empty text.'],
            ["<", "Less than. =A1<B1 returns TRUE when A1 is smaller than B1."],
            [">", "Greater than. =A1>B1 returns TRUE when A1 is larger than B1."],
            ["<=", "Less than or equal to. =A1+5<=100 adds 5 before comparing the result with 100."],
            [">=", "Greater than or equal to. =SUM(A1:A5)>=70 returns TRUE when the total is at least 70."],
          ]}
        />
        <p className="mt-3">
          Use double quotes for text and leave TRUE and FALSE unquoted for logical values.
          Numbers sort below text, and text sorts below logical values. A blank cell compares
          as zero, empty text, or FALSE depending on the other value.
        </p>
        <p className="mt-3">
          Comparisons run from left to right. In <code>{"=1<2<3"}</code>, the first comparison
          returns TRUE. Comparing TRUE with 3 then returns FALSE. Use parentheses to control
          which expression runs first.
        </p>
        <ReferenceGroup
          title="Keyboard controls"
          entries={[
            ["Arrow keys", "In Enter mode, press an arrow after =, an operator, an opening parenthesis, a comma, or a colon to pick a cell next to the one you’re editing."],
            ["Arrow keys in Point mode", "Move the reference one cell. If you selected a range, move from its last endpoint and return to a single cell."],
            ["Shift + Arrow", "In Point mode, keep the first cell fixed and move the other end of the range."],
            ["Ctrl + Arrow", "Pick a reference at the next data boundary. In Point mode, hold Shift as well to extend the range to that boundary."],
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
          Visit the{" "}
          <Link href="/docs/functions" className="font-semibold text-accent underline underline-offset-4">
            Functions page
          </Link>{" "}
          to see which functions PivotBash supports, what arguments they accept, and what they return.
        </p>
        <ReferenceGroup
          title="AutoSum"
          entries={[
            ["Alt + =", "Select a cell and press Alt + = or choose Home → Editing → AutoSum (Σ). PivotBash looks for consecutive numbers above the cell first, then to its left."],
            ["Adjust the range", "Click or drag to replace the suggested range, or use Shift + Arrow to adjust it. If no numbers are adjacent, choose a range inside SUM(). Press Enter to confirm or Esc to cancel."],
            ["Total a selection", "Select a row of numbers to total it on the right, or a block to total each column below. Include an empty rightmost column for row totals. Totals are written immediately into empty cells."],
          ]}
        />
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
            ["Ctrl + Arrow", "Jump to the edge of a continuous block of data. Across a gap, jump to the next occupied cell or the worksheet edge."],
            ["Ctrl + Shift + Arrow", "Extend or shrink the selection to the next data boundary."],
            ["Home", "Move to column A in the current row."],
            ["Ctrl + Home", "Move to A1."],
            ["Ctrl + End", "Move to the intersection of the last used row and last used column."],
            ["Page Up / Page Down", "Move one screen up or down in the same column. Hold Shift to extend the selection, including with Home, Ctrl + Home, and Ctrl + End."],
            ["Ctrl + Space", "Select the entire column."],
            ["Shift + Space", "Select the entire row."],
            ["Ctrl + A", "Select the data region around the active cell. Press again to select the entire worksheet. If the selection already covers the region or the active cell is outside a region, the first press selects the entire worksheet."],
            ["Ctrl + Shift + 8 / Ctrl + *", "Select only the current region, even on repeated presses. Blank rows and columns separate regions. Blank cells inside a region are included."],
          ]}
        />
        <ReferenceGroup
          title="Editing"
          entries={[
            ["F2", "Edit the active cell in place."],
            ["Alt + =", "Insert a SUM formula or total the selected data."],
            ["F4", "Cycle reference locks while editing a formula."],
            ["Ctrl + F2", "Move the cursor to the end of the formula bar."],
            ["Enter", "Confirm the edit and move down. Hold Shift to move up."],
            ["Ctrl + Enter", "Apply the entry from the cell or formula bar to every selected cell. Relative references adjust from the active cell. The selection and active cell stay in place."],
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
            ["#NAME?", "PivotBash doesn’t recognize a function. Check its spelling on the Functions page."],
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
    </DocsPage>
  );
}
