import Link from "next/link";
import { getAISettings } from "@/lib/db/queries";
import { getBraveUsage } from "@/lib/integrations/brave-budget";

/**
 * Shown on every page once this month's Brave Search use reaches 80% of its limit,
 * and again, in red, when the limit is reached. The limit keeps the shared Brave key
 * inside its free credit, so the user hears about it before searches stop rather
 * than finding three features quietly doing less.
 */
export function BraveUsageBanner() {
  let usage;
  try {
    if (!getAISettings().braveSearchApiKey) return null;
    usage = getBraveUsage();
  } catch {
    return null;
  }
  if (!usage.nearCap) return null;

  const link = (
    <Link className="font-medium text-accent underline-offset-2 hover:underline" href="/settings?tab=scan-sources">
      Companies
    </Link>
  );

  if (usage.capReached) {
    return (
      <div className="border-b border-danger/35 bg-danger/10" role="alert">
        <p className="mx-auto max-w-6xl px-6 py-2 text-sm text-ink">
          <strong className="font-semibold">Brave Search is paused until the 1st.</strong>{" "}
          This month&apos;s {usage.cap} searches are used up, so Search for companies, Find the posting and salary
          research skip their web search. Nothing is charged. {link}
        </p>
      </div>
    );
  }

  return (
    <div className="border-b border-warning/35 bg-warning/10" role="status">
      <p className="mx-auto max-w-6xl px-6 py-2 text-sm text-ink">
        <strong className="font-semibold">
          {usage.used} of {usage.cap} Brave searches used this month.
        </strong>{" "}
        At {usage.cap}, Search for companies, Find the posting and salary research stop using Brave until the 1st.{" "}
        {link}
      </p>
    </div>
  );
}
