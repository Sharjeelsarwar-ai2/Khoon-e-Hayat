import { useEffect } from "react";
import { X } from "lucide-react";
import { useLang } from "../lib/i18n";

const SECTIONS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

/**
 * The A-to-Z real-data document, as a modal. It is a roadmap, not a
 * claim: it says plainly that today the app runs on seeded data and a
 * phone simulator, and describes what changes when real donors and
 * hospitals join. Closes on X, backdrop click, or Escape.
 */
export default function RealDataGuide({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useLang();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open ]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/60 p-4 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={t("realData.title")}
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-lift dark:bg-[#111827] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-blood">
              {t("realData.kicker")}
            </p>
            <h2 className="mt-1 font-display text-2xl leading-tight">{t("realData.title")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t("realData.subtitle")}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("realData.close")}
            className="shrink-0 rounded-full border border-line p-2 text-muted transition hover:bg-subtle hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <ol className="mt-6 space-y-4">
          {SECTIONS.map((n) => (
            <li key={n} className="rounded-2xl border border-line bg-subtle p-4">
              <h3 className="text-sm font-bold">{t(`realData.s${n}.title`)}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {t(`realData.s${n}.body`)}
              </p>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-full bg-blood px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blood-bright"
        >
          {t("realData.close")}
        </button>
      </div>
    </div>
  );
}
