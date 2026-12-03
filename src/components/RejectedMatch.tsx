import { XCircle } from "lucide-react";
import type { MatchResult } from "../types";
import { useLang } from "../lib/i18n";

/** The verify moment, shown not hidden: rejected match + reason. */
export default function RejectedMatch({ rejected }: { rejected: MatchResult[] }) {
  const { t } = useLang();
  const shown = rejected.slice(0, 3);
  const extra = rejected.length - shown.length;
  return (
    <section className="rounded-3xl border border-line bg-cream p-5 shadow-soft">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blood/10 text-blood">
        <XCircle className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-blood">
        {t("rejected.kicker")}
      </p>
      <h2 className="mt-1 font-display text-xl">{t("rejected.title")}</h2>
      {rejected.length === 0 ? (
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Bad matches appear here with their reason — e.g. “Donated 6 weeks ago — under 3 months”. Nothing
          rejected yet.
        </p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {shown.map((m) => (
            <li key={m.donor.id} className="rounded-xl bg-white px-3 py-2.5 ring-1 ring-line">
              <p className="text-sm font-semibold">
                {m.donor.name} · {m.donor.bloodGroup}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{m.rejectedReason}</p>
            </li>
          ))}
        </ul>
      )}
      {extra > 0 && (
        <p className="mt-2 text-xs font-semibold text-muted">+ {extra} more rejected</p>
      )}
      <a
        href="#/rejected"
        className="mt-3 inline-block text-xs font-semibold text-blood underline decoration-blood/30 underline-offset-2 hover:decoration-blood"
      >
        {t("common.viewFull")}
      </a>
    </section>
  );
}
