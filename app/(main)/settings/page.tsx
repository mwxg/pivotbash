import { redirect } from "next/navigation";
import { DividerMarquee } from "@/components/DividerMarquee";
import { getAccount } from "@/features/auth/getAccount";
import DisplayNameForm from "@/features/settings/DisplayNameForm";

export const metadata = { title: "Account Settings | PivotBash" };

export default async function SettingsPage() {
  const account = await getAccount();
  if (!account) redirect("/sign-in");
  if (account.profileError) {
    return (
      <p role="alert" className="p-10 text-center text-muted">
        Unable to load your settings. Please reload the page.
      </p>
    );
  }
  if (!account.username) redirect("/sign-up");

  const memberSince = new Date(account.createdAt).toLocaleDateString("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  });

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-5 py-10 sm:px-8 sm:py-14">
      <h1 className="text-3xl font-semibold text-heading">Account Settings</h1>
      <section aria-labelledby="your-info">
        <h2 id="your-info" className="mb-4 text-2xl font-semibold text-heading">
          Your Info
        </h2>
        <dl className="grid gap-6 rounded-xl border border-divider bg-panel p-6 sm:p-8 md:grid-cols-[1fr_1.5fr_1fr]">
          {[
            ["Username", account.username],
            ["Email", account.email],
            ["Member since", memberSince],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0 space-y-1">
              <dt className="font-mono text-sm text-muted">{label}</dt>
              <dd className="wrap-anywhere font-medium text-heading">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <DividerMarquee />
      <section aria-labelledby="public-profile">
        <h2 id="public-profile" className="mb-4 text-2xl font-semibold text-heading">
          Public Profile
        </h2>
        <div className="divide-y divide-divider rounded-xl border border-divider px-6 sm:px-8">
          <DisplayNameForm initialName={account.displayName} username={account.username} />
        </div>
      </section>
    </div>
  );
}
