// Populate Firestore from the seed files: 200 donors -> `donors` collection
// (doc id = donor id), 5 hospitals -> `hospitals` collection.
// Run: node scripts/populate-firestore.mjs  (reads config from .env)
// The app still reads the local seed for now; this seeds the database for
// the Shippability criterion and the Firestore-read wiring step.
import { readFileSync } from "node:fs";
import { initializeApp } from "firebase/app";
import { getFirestore, writeBatch, doc } from "firebase/firestore";

function loadEnv(path) {
  const out = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    out[t.slice(0, eq).trim()] = t.slice(eq + 1).trim();
  }
  return out;
}

const env = loadEnv(new URL("../.env", import.meta.url));
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};
if (!config.apiKey || !config.projectId) {
  console.error("Missing Firebase config in .env — run the Firebase setup first.");
  process.exit(1);
}

const donors = JSON.parse(readFileSync(new URL("../src/data/donors.seed.json", import.meta.url), "utf8"));
const hospitals = JSON.parse(readFileSync(new URL("../src/data/hospitals.seed.json", import.meta.url), "utf8"));

const db = getFirestore(initializeApp(config));
const writes = [
  ...donors.map((d) => ({ col: "donors", id: d.id, data: d })),
  ...hospitals.map((h) => ({ col: "hospitals", id: h.id, data: h })),
];
for (let i = 0; i < writes.length; i += 400) {
  const batch = writeBatch(db);
  for (const w of writes.slice(i, i + 400)) batch.set(doc(db, w.col, w.id), w.data);
  await batch.commit();
}
console.log(`Wrote ${donors.length} donors + ${hospitals.length} hospitals to Firestore project ${config.projectId}.`);
process.exit(0);
