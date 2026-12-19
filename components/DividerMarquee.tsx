const defaultItems = [
  "SUM",
  "Ctrl+C",
  "XLOOKUP",
  "Ctrl+V",
  "FILTER",
  "Alt+=",
  "COUNTIF",
  "Ctrl+Z",
  "SORT",
  "Ctrl+A",
  "INDEX",
  "MATCH",
];

export function DividerMarquee({ items = defaultItems }: { items?: readonly string[] }) {
  if (items.length === 0) return null;

  return (
    <div
      role="separator"
      className="flex overflow-hidden font-mono text-sm text-gray-400 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
    >
      {[0, 1].map((copy) => (
        <div
          key={copy}
          aria-hidden="true"
          className="flex min-w-full shrink-0 animate-divider-marquee justify-around whitespace-nowrap motion-reduce:animate-none"
        >
          {items.map((item, index) => (
            <span key={index} className="px-5">{item}</span>
          ))}
        </div>
      ))}
    </div>
  );
}
