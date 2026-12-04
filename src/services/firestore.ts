import { initializeApp, type FirebaseApp } from "firebase/app";
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  type Firestore,
} from "firebase/firestore";
import type { Donor, RequestRecord } from "../types";
import type { SeededHospital } from "../lib/seed";

/**
 * Firestore — the donor registry and request state.
 * Returns null when Firebase is not configured yet (no .env) — the
 * app then runs on the local seeded registry. Firestore is wired up
 * on build day once the Firebase project exists.
 */
let app: FirebaseApp | null = null;

export function getDb(): Firestore | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY as string | undefined;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined;
  if (!apiKey || !projectId) return null;
  if (!app) {
    app = initializeApp({
      apiKey,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
      projectId,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
      appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
    });
  }
  return getFirestore(app);
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)),
  ]);
}

export interface Registry {
  donors: Donor[];
  hospitals: SeededHospital[];
}

/**
 * Load the donor registry + hospitals from Firestore (the `donors`
 * and `hospitals` collections, populated from the same seed files).
 * Returns null on ANY failure — missing config, no network, a slow
 * read past the timeout, or a malformed doc — so the caller falls
 * back to the local seed. The seed and Firestore hold identical data,
 * so the fallback is invisible to the user.
 */
export async function loadRegistry(timeoutMs = 3000): Promise<Registry | null> {
  const db = getDb();
  if (!db) return null;
  try {
    const [donorSnap, hospitalSnap] = await withTimeout(
      Promise.all([getDocs(collection(db, "donors")), getDocs(collection(db, "hospitals"))]),
      timeoutMs,
      "Registry load",
    );
    const donors = donorSnap.docs
      .map((d) => d.data() as Donor)
      .filter((d) => d && typeof d.id === "string" && typeof d.bloodGroup === "string");
    const hospitals = hospitalSnap.docs
      .map((d) => d.data() as SeededHospital)
      .filter((h) => h && typeof h.id === "string" && typeof h.name === "string");
    if (donors.length === 0 || hospitals.length === 0) return null;
    return { donors, hospitals };
  } catch {
    return null;
  }
}

/**
 * Write a submitted request + its outcome to the `requests`
 * collection (doc id = the request id). Fire-and-forget safe: it
 * never throws, so a Firestore outage can never break the pipeline —
 * the caller does not await it.
 */
export async function saveRequest(record: RequestRecord): Promise<void> {
  const db = getDb();
  if (!db) return;
  try {
    await setDoc(doc(db, "requests", record.id), { ...record });
  } catch (e) {
    console.warn("Firestore saveRequest failed (request kept locally):", e);
  }
}

/** Patch a request doc (status / outcome updates). Never throws. */
export async function updateRequest(id: string, patch: Partial<RequestRecord>): Promise<void> {
  const db = getDb();
  if (!db) return;
  try {
    await updateDoc(doc(db, "requests", id), { ...patch });
  } catch (e) {
    console.warn("Firestore updateRequest failed (request kept locally):", e);
  }
}

/**
 * Load Desk history from Firestore, latest first. Returns [] on any
 * failure (missing config, no network, timeout) — the Desk then shows
 * only this session's requests, as before.
 */
export async function loadHistory(limitN = 50, timeoutMs = 3000): Promise<RequestRecord[]> {
  const db = getDb();
  if (!db) return [];
  try {
    const snap = await withTimeout(
      getDocs(query(collection(db, "requests"), orderBy("createdAt", "desc"), limit(limitN))),
      timeoutMs,
      "History load",
    );
    return snap.docs
      .map((d) => d.data() as RequestRecord)
      .filter((r) => r && typeof r.id === "string" && typeof r.hospital === "string");
  } catch {
    return [];
  }
}
