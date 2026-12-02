import type { Donor } from "../types";
import donorsJson from "../data/donors.seed.json";
import hospitalsJson from "../data/hospitals.seed.json";

/**
 * Seeded demo registry. Every donor is labelled demo data everywhere
 * it appears — never present a seeded donor as a real person.
 * Full registry: 200 donors across Karachi, Lahore, Faisalabad and Gojra
 * (all 8 blood groups). Positions are approximate — see src/lib/geo.ts.
 */
export const SEEDED_DONORS: Donor[] = donorsJson as Donor[];

export interface SeededHospital {
  id: string;
  name: string;
  city: string;
  area: string;
}

export const SEEDED_HOSPITALS: SeededHospital[] = hospitalsJson as SeededHospital[];
