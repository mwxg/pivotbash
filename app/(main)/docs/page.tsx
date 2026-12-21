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
        <h2 className="font-sans text-3xl font-semibold text-heading">Functions</h2>
        <p className="mt-2">
          Start a formula with = and separate arguments with commas. For example, =SUM(A1:A5,10)
          adds 10 to the total of cells A1 through A5.
        </p>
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
        <p className="mt-2">Select a worksheet cell to use these shortcuts.</p>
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
            ["Ctrl + F2", "Move the cursor to the end of the formula bar."],
            ["Enter", "Confirm the edit and move down. Hold Shift to move up."],
            ["Tab", "Confirm the edit and move right. Hold Shift to move left."],
            ["Esc", "Cancel the current edit."],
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
    </article>
  );
}
