import Link from "next/link";
import { buttonStyles } from "@/components/buttonStyles";

const modes = [
  { label: "Ranked", href: "/ranked" },
  { label: "Solo", href: "/solo" },
  { label: "Sandbox", href: "/sandbox" },
];

export default function Home() {
  return (
    <div className="relative grid min-h-[calc(100dvh-3.75rem)] place-items-center px-5 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--color-divider)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-divider)_1px,transparent_1px)] bg-size-[88px_32px] bg-center mask-radial-from-20% mask-radial-to-75%"
      />
      <section
        aria-labelledby="home-title"
        className="relative z-40 w-full max-w-xl border border-white/90 bg-page/60 px-6 py-12 text-center shadow-[0_18px_60px_-16px_rgb(20_60_40/0.22)] ring-1 ring-accent/10 backdrop-blur-md sm:px-12 sm:py-16"
      >
        <h1
          id="home-title"
          className="font-mono text-4xl font-bold tracking-tight text-heading sm:text-6xl"
        >
          PivotBash
        </h1>
        <p className="mt-4 text-lg text-muted">&lt;3</p>
        <div className="mt-9 grid gap-3 sm:grid-cols-3">
          {modes.map(({ label, href }) => (
            <Link key={href} href={href} className={buttonStyles.primary}>
              {label}
            </Link>
          ))}
        </div>
        <p className="mt-5 text-sm text-muted">
          Need help? Visit{" "}
          <Link href="/docs" className="underline underline-offset-4 hover:text-accent">
            PivotBash docs
          </Link>.
        </p>
      </section>
    </div>
  );
}
