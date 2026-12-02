import type { Donor } from "../types";
import type { SeededHospital } from "./seed";

/**
 * Geography for the real Leaflet map — deterministic, no network calls.
 *
 * Donor positions are APPROXIMATE by design: the seed registry records a
 * city and an area, never a home address, so each donor gets a fixed
 * pseudo-random offset (from their id) around their city centre. The pin
 * is honest about the city, approximate within it — and the map says so.
 * Hospital positions are approximate too (near the named area, not
 * surveyed). Never present a pin as a donor's exact address.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

export const CITY_CENTRES: Record<Donor["city"], LatLng> = {
  Karachi: { lat: 24.8607, lng: 67.0011 },
  Lahore: { lat: 31.5204, lng: 74.3587 },
  Faisalabad: { lat: 31.4504, lng: 73.135 },
  Gojra: { lat: 31.7687, lng: 72.6869 },
};

/** Approximate hospital positions, near the named area. */
const HOSPITAL_COORDS: Record<string, LatLng> = {
  h001: { lat: 24.8695, lng: 67.0743 }, // Aga Khan, Stadium Road, Karachi
  h002: { lat: 31.4697, lng: 74.2728 }, // Shaukat Khanum, Johar Town, Lahore
  h003: { lat: 31.418, lng: 73.079 }, // Allied, Jail Road, Faisalabad
  h004: { lat: 31.769, lng: 72.687 }, // DHQ Gojra, Main Jhang Road
  h005: { lat: 31.521, lng: 74.329 }, // Services, Ghaus-ul-Azam Road, Lahore
};

export function hospitalCoords(hospital: SeededHospital): LatLng {
  return HOSPITAL_COORDS[hospital.id] ?? CITY_CENTRES[hospital.city as Donor["city"]] ?? { lat: 31.5204, lng: 74.3587 };
}

/** Small deterministic hash of a string — same id, same offset, every load. */
function hash01(input: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

/** A donor's approximate position: city centre + a fixed offset (~±6 km). */
export function donorCoords(donor: Donor): LatLng {
  const centre = CITY_CENTRES[donor.city];
  const dx = (hash01(donor.id, 11) - 0.5) * 0.11; // ±0.055° lat ≈ ±6 km
  const dy = (hash01(donor.id, 29) - 0.5) * 0.13; // ±0.065° lng ≈ ±6 km
  return { lat: centre.lat + dx, lng: centre.lng + dy };
}

/** Great-circle distance in kilometres. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Distance from one hospital to every donor — feeds the real Matcher. */
export function distancesFromHospital(hospital: SeededHospital, donors: Donor[]): Map<string, number> {
  const h = hospitalCoords(hospital);
  const out = new Map<string, number>();
  for (const donor of donors) {
    out.set(donor.id, haversineKm(h, donorCoords(donor)));
  }
  return out;
}
