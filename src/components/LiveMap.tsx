import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { SEEDED_DONORS, SEEDED_HOSPITALS } from "../lib/seed";
import { donorCoords, hospitalCoords } from "../lib/geo";
import { isEligible } from "../lib/bloodRules";
import type { EmergencyRequest, MatchResult } from "../types";

/**
 * Live map — REAL Leaflet + OpenStreetMap (Esri World Dark Gray tiles, free,
 * attribution included), wired to the real Matcher.
 *
 * (CARTO dark tiles were tried first — they now need an API key and render
 * an "API KEY REQUIRED" watermark, so the map uses Esri's key-free dark
 * canvas instead. Same dark look, no watermark.)
 *
 * Donor pins are approximate positions within each donor's city (the seed
 * records a city and an area, never an address — see src/lib/geo.ts).
 * Hospital markers are approximate too, near the named area.
 *
 * No request yet: the whole registry across the four cities.
 * Request submitted: the map fits the hospital + the verified matches,
 * matched pins get a red ring, everyone else dims.
 */

const TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}";
const TILE_ATTRIBUTION =
  "Esri, HERE, Garmin, &copy; OpenStreetMap contributors, and the GIS User Community";

function donorIcon(isMatch: boolean, eligible: boolean, dimmed: boolean): L.DivIcon {
  const cls = [
    "khoon-pin-dot",
    eligible ? "khoon-pin-ok" : "khoon-pin-flag",
    isMatch ? "khoon-pin-match" : "",
    dimmed ? "khoon-pin-dim" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return L.divIcon({
    className: "khoon-pin",
    html: `<span class="${cls}"></span>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

function hospitalIcon(isTarget: boolean): L.DivIcon {
  return L.divIcon({
    className: "khoon-hospital",
    html: `<span class="khoon-hospital-dot${isTarget ? " khoon-hospital-target" : ""}">+</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

export default function LiveMap({
  request,
  matches,
}: {
  request: EmergencyRequest | null;
  matches: MatchResult[] | null;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);

  // Create the map once.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
      attributionControl: true,
    });
    map.zoomControl.setPosition("bottomright");
    L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION }).addTo(map);
    markersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
  }, []);

  // Rebuild markers + view whenever the request or its matches change.
  useEffect(() => {
    const map = mapRef.current;
    const markers = markersRef.current;
    if (!map || !markers) return;
    markers.clearLayers();
    const now = new Date();
    const matchedIds = new Set((matches ?? []).map((m) => m.donor.id));
    const verifiedMatches = (matches ?? []).filter((m) => m.verified);
    const verifiedIds = new Set(verifiedMatches.map((m) => m.donor.id));
    const byId = new Map((matches ?? []).map((m) => [m.donor.id, m]));

    for (const donor of SEEDED_DONORS) {
      const isMatch = verifiedIds.has(donor.id);
      const dimmed = request !== null && !matchedIds.has(donor.id);
      const pos = donorCoords(donor);
      const marker = L.marker([pos.lat, pos.lng], {
        icon: donorIcon(isMatch, isEligible(donor, now), dimmed),
      });
      const match = byId.get(donor.id);
      const status = match
        ? match.verified
          ? `Verified · ${match.distanceKm.toFixed(1)} km away`
          : `Not verified — ${match.rejectedReason ?? "ineligible"}`
        : isEligible(donor, now)
          ? "Verified donor"
          : "Pending — not verified yet";
      marker.bindPopup(
        `<strong>${donor.name}</strong><br/>${donor.bloodGroup} · ${donor.area}, ${donor.city}<br/>${status}`,
      );
      markers.addLayer(marker);
    }

    for (const hospital of SEEDED_HOSPITALS) {
      const pos = hospitalCoords(hospital);
      const isTarget = request?.hospital === hospital.name;
      const marker = L.marker([pos.lat, pos.lng], { icon: hospitalIcon(isTarget) });
      marker.bindPopup(`<strong>${hospital.name}</strong><br/>${hospital.area}, ${hospital.city}`);
      markers.addLayer(marker);
    }

    if (request && verifiedMatches.length > 0) {
      const target = SEEDED_HOSPITALS.find((h) => h.name === request.hospital);
      const points: Array<[number, number]> = [];
      if (target) {
        const p = hospitalCoords(target);
        points.push([p.lat, p.lng]);
      }
      for (const m of verifiedMatches.slice(0, 10)) {
        const p = donorCoords(m.donor);
        points.push([p.lat, p.lng]);
      }
      map.fitBounds(L.latLngBounds(points), { padding: [40, 40] });
    } else if (!request) {
      const all: Array<[number, number]> = [
        ...SEEDED_DONORS.map((d) => {
          const p = donorCoords(d);
          return [p.lat, p.lng] as [number, number];
        }),
        ...SEEDED_HOSPITALS.map((h) => {
          const p = hospitalCoords(h);
          return [p.lat, p.lng] as [number, number];
        }),
      ];
      map.fitBounds(L.latLngBounds(all), { padding: [30, 30] });
    }
    map.invalidateSize();
  }, [request, matches]);

  const verifiedCount = (matches ?? []).filter((m) => m.verified).length;

  return (
    <section
      id="map"
      className="relative min-h-[460px] overflow-hidden rounded-3xl bg-ink shadow-lift ring-1 ring-ink/20 sm:min-h-80"
      aria-label="Live map"
    >
      <div ref={containerRef} className="absolute inset-0 z-0" />

      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="rounded-full bg-ink/60 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-white/70 ring-1 ring-white/10 backdrop-blur-sm">
            Live map
          </p>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/80 ring-1 ring-white/15 backdrop-blur-sm">
            OpenStreetMap · Live
          </span>
        </div>
        <div className="max-w-[calc(100%-72px)] rounded-2xl bg-ink/70 p-4 ring-1 ring-white/10 backdrop-blur-sm">
          <h2 className="font-display text-2xl text-white">
            {request
              ? `${verifiedCount} verified donor${verifiedCount === 1 ? "" : "s"} near ${request.hospital}`
              : "Donors near the hospital"}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-white/65">
            Real map — Leaflet + OpenStreetMap. Pins are approximate positions within each donor&apos;s city;
            tap a pin for the donor. Submit a request and the map fits the hospital and its verified
            matches.
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-semibold text-white/75">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> Verified
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> Pending
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-blood-bright ring-1 ring-white/60" /> Hospital
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
