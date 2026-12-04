import { ShieldCheck } from "lucide-react";
import type { BloodGroup } from "../types";
import { useLang } from "../lib/i18n";

/**
 * When the matched donor's blood group differs from the requested
 * group, say so explicitly — a cross-match is a deliberate,
 * compatible match, not a wrong-group error. A judge (or a family)
 * seeing "O-" next to an "AB-" request should not have to guess
 * whether the app made a mistake. Renders nothing on an exact match
 * (the identical group is self-evident) or when the requested group
 * is unknown.
 */
export default function CrossMatchNote({
  requestGroup,
  donorGroup,
  className = "",
}: {
  requestGroup: BloodGroup | null | undefined;
  donorGroup: BloodGroup;
  className?: string;
}) {
  const { t } = useLang();
  if (!requestGroup || requestGroup === donorGroup) return null;
  const universal = donorGroup === "O-";
  return (
    <p className={`flex items-center gap-1.5 text-xs font-semibold text-ok ${className}`}>
      <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {universal
        ? t("match.crossMatchUniversal", { donor: donorGroup, request: requestGroup })
        : t("match.crossMatch", { donor: donorGroup, request: requestGroup })}
    </p>
  );
}
