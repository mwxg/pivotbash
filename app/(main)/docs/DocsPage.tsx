import Link from "next/link";
import type { ReactNode } from "react";

const pages = [
  { href: "/docs", label: "Overview" },
  { href: "/docs/functions", label: "Functions" },
] as const;

type DocsPageProps = {
  current: typeof pages[number]["label"];
  sidebar?: ReactNode;
  children: ReactNode;
};

export function DocsPage({ current, children, sidebar }: DocsPageProps) {
  return (
    <div className="mx-auto grid max-w-4xl gap-8 px-5 py-8 sm:px-10 sm:py-12 lg:max-w-none lg:grid-cols-[9rem_minmax(0,1fr)_9rem] lg:py-16">
      <nav
        aria-label="Documentation"
        className="flex self-start border-b border-divider font-sans font-medium text-navigation lg:sticky lg:top-8 lg:flex-col lg:border-b-0 lg:border-l"
      >
        {pages.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={current === label ? "page" : undefined}
            className="-mb-px border-b-2 border-transparent px-4 py-3 hover:bg-nav-highlight aria-[current=page]:border-accent aria-[current=page]:text-accent lg:mb-0 lg:-ml-px lg:border-b-0 lg:border-l-2"
          >
            {label}
          </Link>
        ))}
      </nav>
      {sidebar && (
        <aside className="self-start lg:sticky lg:top-8 lg:col-start-3 lg:row-start-1">
          {sidebar}
        </aside>
      )}
      <article className="mx-auto w-full min-w-0 max-w-[51rem] text-left font-mono text-sm leading-6 sm:text-base sm:leading-7">
        {children}
      </article>
    </div>
  );
}

type ReferenceGroupProps = {
  heading?: "h3" | "h4";
  title: string;
  entries: [string, string][];
};

export function ReferenceGroup({ title, entries, heading: Heading = "h3" }: ReferenceGroupProps) {
  return (
    <section className="mt-8">
      <Heading className="font-sans text-xl font-semibold text-heading">{title}</Heading>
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
