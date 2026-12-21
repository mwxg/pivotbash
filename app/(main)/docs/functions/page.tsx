import { DividerMarquee } from "@/components/DividerMarquee";
import { documentedFunctions } from "@/features/spreadsheet/docs/functions";
import { DocsPage, ReferenceGroup } from "../DocsPage";
import { CategoryNavigation } from "./CategoryNavigation";

export const metadata = { title: "Functions | PivotBash docs" };

const categories = [...new Set(documentedFunctions.map(item => item.category))];
const sections = categories.map(category => ({
  category,
  entries: documentedFunctions.filter(item => item.category === category)
    .sort((a, b) => a.name.localeCompare(b.name, "en")),
}));

export default function FunctionsPage() {
  return (
    <DocsPage current="Functions" sidebar={<CategoryNavigation categories={categories} />}>
      <header>
        <h1 className="font-sans text-5xl font-bold tracking-tight text-heading sm:text-6xl">Functions</h1>
        <p className="mt-4">
          Start a formula with = and separate arguments with commas. An argument can be a value,
          a cell reference, or a calculation that returns the expected type. Where a range is
          accepted, it counts as one argument regardless of its size.
          If two ranges overlap, both include the shared cells in the calculation.
        </p>
        <p className="mt-4">
          Square brackets mark optional arguments. The ellipsis means you can add more.
          Leave the brackets and ellipsis out when typing a formula.
        </p>
      </header>

      {sections.map(({ category, entries }) => (
        <section key={category} aria-labelledby={category.toLowerCase()}>
          <div className="my-8">
            <DividerMarquee />
          </div>
          <h2 id={category.toLowerCase()} className="scroll-mt-8 font-sans text-3xl font-semibold text-heading">
            {category}
          </h2>
          {entries.map(({ name, description, signature, argumentRows, remarks, repeating, maxArguments }) => (
            <section className="mt-10" key={name} aria-labelledby={name}>
              <h3 id={name} className="scroll-mt-8 font-sans text-2xl font-semibold text-heading">{name}</h3>
              <p className="mt-2">{description}</p>
              <p className="mt-4 font-semibold text-accent [overflow-wrap:anywhere]">{signature}</p>
              {argumentRows.length > 0 ? (
                <ReferenceGroup heading="h4" title="Arguments" entries={argumentRows} />
              ) : (
                <p className="mt-4">This function takes no arguments.</p>
              )}
              {repeating && <p className="mt-4">Accepts up to {maxArguments} arguments.</p>}
              {remarks.map(remark => <p key={remark} className="mt-4">{remark}</p>)}
            </section>
          ))}
        </section>
      ))}
    </DocsPage>
  );
}
