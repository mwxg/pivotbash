import { DividerMarquee } from "@/components/DividerMarquee";
import { sum } from "@/features/spreadsheet/formulas/functions/math";
import { average, count, countA, max, min } from "@/features/spreadsheet/formulas/functions/statistical";
import { DocsPage, ReferenceGroup } from "../DocsPage";

export const metadata = { title: "Functions | PivotBash docs" };

const functions = [
  {
    definition: sum,
    category: "Math",
    argument: "number",
    first: "The first number, cell, range, or calculation to add.",
    more: "Additional values or ranges to include in the total.",
    behavior: "SUM returns 0 when there are no numbers. A running total too large to store produces a #NUM! error.",
  },
  {
    definition: average,
    category: "Statistical",
    argument: "number",
    first: "The first number, cell, range, or calculation to include in the mean.",
    more: "Additional values or ranges. AVERAGE gives every numeric value equal weight, even across ranges of different sizes.",
    behavior: "AVERAGE divides the sum by the count of numeric values, including zeros. With no numbers, it returns a #DIV/0! error.",
  },
  {
    definition: min,
    category: "Statistical",
    argument: "number",
    first: "The first number, cell, range, or calculation to compare.",
    more: "Additional values or ranges to search for a smaller number.",
    behavior: "A blank cell cannot lower the minimum. If all numbers are positive, MIN returns the smallest positive value. With no numbers, it returns 0.",
  },
  {
    definition: max,
    category: "Statistical",
    argument: "number",
    first: "The first number, cell, range, or calculation to compare.",
    more: "Additional values or ranges to search for a larger number.",
    behavior: "A blank cell cannot raise the maximum. If all numbers are negative, MAX returns the one closest to zero. With no numbers, it returns 0.",
  },
  {
    definition: count,
    category: "Statistical",
    argument: "value",
    first: "The first value, cell, range, or calculation to check for numbers.",
    more: "Additional values or ranges to include in the count.",
    behavior: "COUNT includes zero and negative numbers. It skips blanks, text (including numbers stored as text), booleans, and errors. It returns 0 if nothing is numeric.",
  },
  {
    definition: countA,
    category: "Statistical",
    argument: "value",
    first: "The first value, cell, range, or calculation to check for content.",
    more: "Additional values or ranges to check for nonempty cells.",
    behavior: "COUNTA skips only empty cells. Zero, FALSE, text, and error values each count as one. A fully blank range returns 0.",
  },
];

const categories = [...new Set(functions.map(item => item.category))];

function CategoryNavigation() {
  return (
    <nav aria-label="Function categories" className="flex flex-wrap items-center gap-x-4 font-sans text-navigation lg:block lg:border-l lg:border-divider">
      <h2 className="font-semibold text-heading lg:px-4 lg:py-3">Categories</h2>
      {categories.map(category => (
        <a
          key={category}
          href={`#${category.toLowerCase()}`}
          className="block py-2 font-medium hover:bg-nav-highlight hover:text-accent lg:px-4"
        >
          {category}
        </a>
      ))}
    </nav>
  );
}

export default function FunctionsPage() {
  return (
    <DocsPage current="Functions" sidebar={<CategoryNavigation />}>
      <header>
        <h1 className="font-sans text-5xl font-bold tracking-tight text-heading sm:text-6xl">Functions</h1>
        <p className="mt-4">
          Start a formula with = and separate arguments with commas. Each function below accepts
          1 to 255 arguments. A range uses one argument, even when it contains many cells.
          If two ranges overlap, both include the shared cells in the calculation.
        </p>
        <p className="mt-4">
          Square brackets mark optional arguments. The ellipsis means you can add more.
          Leave the brackets and ellipsis out when typing a formula.
        </p>
      </header>

      {categories.map(category => (
        <section key={category} aria-labelledby={category.toLowerCase()}>
          <div className="my-8">
            <DividerMarquee />
          </div>
          <h2 id={category.toLowerCase()} className="scroll-mt-8 font-sans text-3xl font-semibold text-heading">
            {category}
          </h2>
          {functions.filter(item => item.category === category).map(({ definition: { name, description }, argument, first, more, behavior }) => (
            <section className="mt-10" key={name} aria-labelledby={name}>
              <h3 id={name} className="scroll-mt-8 font-sans text-2xl font-semibold text-heading">{name}</h3>
              <p className="mt-2">{description}</p>
              <p className="mt-4 font-semibold text-accent">={name}({argument}1, [{argument}2], …)</p>
              <ReferenceGroup
                heading="h4"
                title="Arguments"
                entries={[
                  [`${argument}1`, first],
                  [`[${argument}2], …`, more],
                ]}
              />
              {argument === "number" && (
                <p className="mt-4">
                  {name} skips blank cells, text, and booleans. An error in the input carries through to the result.
                </p>
              )}
              <p className="mt-4">{behavior}</p>
            </section>
          ))}
        </section>
      ))}
    </DocsPage>
  );
}
