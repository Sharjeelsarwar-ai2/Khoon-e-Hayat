import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { SEEDED_DONORS, SEEDED_HOSPITALS, type SeededHospital } from "../lib/seed";
import { donorCoords, hospitalCoords } from "../lib/geo";
import { isEligible } from "../lib/bloodRules";
import type { Donor, EmergencyRequest, MatchResult } from "../types";
import { useLang } from "../lib/i18n";

/**
 * Live map — REAL Leaflet + OpenStreetMap (standard street tiles, light),
 * wired to the real Matcher. The map matches the Gemini reference: a light
 * street map with a header row (city + counts + filters), a legend pill,
 * a dashed radius circle, and zoom top-left.
 *
 * (An earlier dark Esri canvas was replaced at the user's word — the map
 * should be the same as the Gemini one, light street tiles, not dark.)
 *
 * Donor pins are approximate positions within each donor's city (the seed
 * records a city and an area, never an address — see src/lib/geo.ts).
 * Hospital markers are approximate too, near the named area.
 *
 * No request yet: the whole registry across the four cities.
 * Request submitted: the map fits the hospital + the verified matches,
 * matched pins get a red ring, everyone else dims. A dashed circle shows
 * the live search radius around the hospital, and All / Verified /
 * Rejected filters pick which pins show.
 */

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
/** Dark mode — CartoDB dark matter tiles, same street data, dark canvas. */
const DARK_TILE_URL = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
const DARK_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

type MapFilter = "all" | "verified" | "rejected";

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
  radiusKm,
  visible = true,
  dark = false,
  donors = SEEDED_DONORS,
  hospitals = SEEDED_HOSPITALS,
}: {
  request: EmergencyRequest | null;
  matches: MatchResult[] | null;
  radiusKm: number;
  /** Whether the map is visible right now (the view switcher hides it).
      When it becomes visible again, Leaflet needs invalidateSize(). */
  visible?: boolean;
  /** Dark mode — the tile layer switches to CartoDB dark matter. */
  dark?: boolean;
  /** Donors + hospitals to pin — the Firestore-loaded registry when
      available, the local seed otherwise (identical data). */
  donors?: Donor[];
  hospitals?: SeededHospital[];
}) {
  const { t } = useLang();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const [filter, setFilter] = useState<MapFilter>("all");

  // Create the map once (no tile layer here — the effect below owns it).
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
      attributionControl: true,
    });
    map.zoomControl.setPosition("topleft");
    markersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Tile layer — light OSM in light mode, CartoDB dark matter in dark
  // mode. The old layer is removed before the new one is added, so the
  // two never stack, and the attribution updates with the layer.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    tileLayerRef.current = L.tileLayer(dark ? DARK_TILE_URL : TILE_URL, {
      maxZoom: 19,
      attribution: dark ? DARK_TILE_ATTRIBUTION : TILE_ATTRIBUTION,
    }).addTo(map);
  }, [dark]);

  // The view switcher hides the map (display: none) instead of
  // unmounting it. When it becomes visible again, Leaflet must
  // re-measure the container or the tiles render at the wrong size.
  useEffect(() => {
    if (!visible) return;
    const map = mapRef.current;
    if (!map) return;
    const id = setTimeout(() => map.invalidateSize(), 50);
    return () => clearTimeout(id);
  }, [visible]);

  // Rebuild markers + view whenever the request, its matches, the radius or the filter changes.
  useEffect(() => {
    const map = mapRef.current;
    const markers = markersRef.current;
    if (!map || !markers) return;
    markers.clearLayers();
    const now = new Date();
    const matchedIds = new Set((matches ?? []).map((m) => m.donor.id));
    const verifiedMatches = (matches ?? []).filter((m) => m.verified);
    const verifiedIds = new Set(verifiedMatches.map((m) => m.donor.id));
    const rejectedIds = new Set((matches ?? []).filter((m) => !m.verified).map((m) => m.donor.id));
    const byId = new Map((matches ?? []).map((m) => [m.donor.id, m]));

    const showDonor = (donorId: string): boolean => {
      if (filter === "verified") return verifiedIds.has(donorId);
      if (filter === "rejected") return rejectedIds.has(donorId);
      return true;
    };

    for (const donor of donors) {
      if (!showDonor(donor.id)) continue;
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

    for (const hospital of hospitals) {
      const pos = hospitalCoords(hospital);
      const isTarget = request?.hospital === hospital.name;
      const marker = L.marker([pos.lat, pos.lng], { icon: hospitalIcon(isTarget) });
      marker.bindPopup(`<strong>${hospital.name}</strong><br/>${hospital.area}, ${hospital.city}`);
      markers.addLayer(marker);
    }

    // Dashed search-radius circle around the target hospital.
    // The map then fits the CIRCLE's bounds (not just the match points),
    // so the whole boundary is in view — the circle used to be larger
    // than the fitted view and its edge fell outside the screen.
    // The bounds are computed from the centre + radius WITHOUT the
    // map (LatLng.toBounds), never circle.getBounds(): getBounds()
    // reads this._map, and the circle is only on the map once its
    // layer group is — on a remount that ordering threw
    // "this._map is undefined" and blanked the whole page.
    let circleBounds: L.LatLngBounds | null = null;
    if (request) {
      const target = hospitals.find((h) => h.name === request.hospital);
      if (target) {
        const p = hospitalCoords(target);
        const circle = L.circle([p.lat, p.lng], {
          radius: radiusKm * 1000,
          color: "#dc2626",
          weight: 2,
          dashArray: "8 6",
          fillColor: "#fda4af",
          fillOpacity: 0.18,
        });
        circle.addTo(markers);
        circleBounds = L.latLng(p.lat, p.lng).toBounds(radiusKm * 1000);
      }
    }

    if (request && circleBounds) {
      map.fitBounds(circleBounds, { padding: [24, 24] });
    } else if (request && verifiedMatches.length > 0) {
      const target = hospitals.find((h) => h.name === request.hospital);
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
      // No request yet — a fixed Pakistan view (the four cities), not a
      // fitBounds over all 200 donors. The old fit zoomed out to the
      // whole world and left a grey unfilled band below the tiles.
      map.setView([29.8, 71.0], 6);
    }
    map.invalidateSize();
  }, [request, matches, radiusKm, filter, donors, hospitals]);

  const verifiedCount = (matches ?? []).filter((m) => m.verified).length;
  const rejectedCount = (matches ?? []).filter((m) => !m.verified).length;
  const targetHospital = request
    ? hospitals.find((h) => h.name === request.hospital)
    : null;

  const chip = (f: MapFilter, label: string) => (
    <button
      key={f}
      type="button"
      onClick={() => setFilter(f)}
      aria-pressed={filter === f}
      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
        filter === f
          ? "bg-blood text-white shadow-glow"
          : "bg-ink/5 text-muted ring-1 ring-line hover:bg-blood-soft hover:text-blood"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div id="map" className="order-3 lg:order-2">
      {/* Map header — hospital, live counts, and the pin filters. */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-cream px-5 py-3.5 shadow-soft">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blood">{t("map.liveMap")}</p>
          <h2 className="mt-0.5 truncate font-display text-xl leading-snug">
            {targetHospital
              ? `${targetHospital.city} — ${targetHospital.name}`
              : t("map.donorsNear")}
          </h2>
          {request && (
            <p className="mt-0.5 text-[13px] text-muted">
              {matches === null
                ? t("map.matching")
                : `${verifiedCount} ${t("map.verified").toLowerCase()} · ${rejectedCount} ${t("map.rejected").toLowerCase()} · ${radiusKm} km`}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter map pins">
          {chip("all", t("map.all"))}
          {chip("verified", t("map.verified"))}
          {chip("rejected", t("map.rejected"))}
        </div>
      </div>

      <section
        className="relative min-h-[560px] overflow-hidden rounded-3xl bg-[#e8e4da] shadow-lift ring-1 ring-line dark:bg-[#0f172a] sm:min-h-[560px] lg:min-h-[600px]"
        aria-label="Live map"
      >
        <div ref={containerRef} className="absolute inset-0 z-0" />

        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="rounded-full bg-ink/70 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-white ring-1 ring-white/10 backdrop-blur-sm dark:bg-slate-950/70">
              {t("map.liveMap")}
            </p>
            <span className="rounded-full bg-ink/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white ring-1 ring-white/10 backdrop-blur-sm dark:bg-slate-950/70">
              {t("map.live")}
            </span>
          </div>
          {/* Legend — a small pill at the bottom centre, like the Gemini
              map. The big info card used to cover two-thirds of the map;
              the heading and intro now live in the header row above it. */}
          <div className="flex justify-center">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-full bg-cream/95 px-4 py-2 text-[11px] font-semibold text-muted shadow-soft ring-1 ring-line backdrop-blur-sm">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> {t("map.verified")}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> {t("map.pending")}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-blood-bright ring-1 ring-blood/40" />{" "}
                {t("map.hospital")}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-ink/25 ring-1 ring-ink/30" />{" "}
                {t("map.outOfRange")}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
