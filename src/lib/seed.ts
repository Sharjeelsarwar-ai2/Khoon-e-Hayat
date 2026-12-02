import type { Donor } from "../types";
import donorsJson from "../data/donors.seed.json";
import hospitalsJson from "../data/hospitals.seed.json";

/**
 * Seeded demo registry. Every donor is labelled demo data everywhere
 * it appears — never present a seeded donor as a real person.
 * Full registry (~200 donors, 3 cities) lands on build day; this
 * 12-donor sample proves the shape now.
 */
export const SEEDED_DONORS: Donor[] = donorsJson as Donor[];

export interface SeededHospital {
  id: string;
  name: string;
  city: string;
  area: string;
}

export const SEEDED_HOSPITALS: SeededHospital[] = hospitalsJson as SeededHospital[];
