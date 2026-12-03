import type { RequestDraft } from "../components/RequestForm";

/**
 * Demo presets — one-click scenarios for the judges.
 * Each fills the request form AND runs the full pipeline, so a judge
 * sees the whole agent team work from a single click.
 *
 * Labels are honest about what the scenario is. There is deliberately
 * NO "no donor in range" preset: every blood group at every seeded
 * hospital has verified donors within the starting 25 km radius (the
 * seed covers all 8 groups in all 4 cities), so a no-donor preset
 * would be a lie. The fourth preset is instead the tightest real
 * match — O- (compatible with O- only) at DHQ Gojra, the shortest
 * verified queue — which is the best setup for the Simulate
 * No-Response / escalation demo.
 */

export interface DemoPreset {
  id: string;
  labelEn: string;
  labelUr: string;
  draft: RequestDraft;
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: "emergency-akuh",
    labelEn: "2 AM Emergency: O- @ AKUH Karachi",
    labelUr: "رات 2 بجے ہنگامی: O- @ آغا خان کراچی",
    draft: {
      bloodGroup: "O-",
      hospital: "Aga Khan University Hospital",
      urgency: "critical",
      units: 2,
      contactName: "Family member",
    },
  },
  {
    id: "rare-skmch",
    labelEn: "Rare Group: AB- @ SKMCH Lahore",
    labelUr: "نایاب گروپ: AB- @ شوکت خانم لاہور",
    draft: {
      bloodGroup: "AB-",
      hospital: "Shaukat Khanum Memorial Hospital",
      urgency: "critical",
      units: 2,
      contactName: "Family member",
    },
  },
  {
    id: "district-gojra",
    labelEn: "District Hospital: B+ @ DHQ Gojra",
    labelUr: "ضلعی ہسپتال: B+ @ ڈی ایچ کیو گوجرہ",
    draft: {
      bloodGroup: "B+",
      hospital: "DHQ Hospital Gojra",
      urgency: "urgent",
      units: 2,
      contactName: "Family member",
    },
  },
  {
    id: "tight-gojra",
    labelEn: "Short Queue: O- @ DHQ Gojra",
    labelUr: "مختصر قطار: O- @ ڈی ایچ کیو گوجرہ",
    draft: {
      bloodGroup: "O-",
      hospital: "DHQ Hospital Gojra",
      urgency: "critical",
      units: 1,
      contactName: "Family member",
    },
  },
];
