// One-time import of colleges and universities in Gujarat from OpenStreetMap
// (Overpass API, free, no key). Nothing here is typed from memory.
//
//   node scripts/seedColleges.js           preview only: count + 20 sample names
//   node scripts/seedColleges.js --insert  write them (as "approved") to the database
//
// Safe to run twice: colleges already in the database are skipped.
import "dotenv/config";
import mongoose from "mongoose";
import College from "../models/College.js";
import { normalizeName } from "../lib/college.js";
import { linkLegacyColleges } from "../lib/collegeDb.js";

const ENDPOINTS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
const QUERY = `[out:json][timeout:180];
area["name"="Gujarat"]["admin_level"="4"]["boundary"="administrative"]->.a;
nwr["amenity"~"^(university|college)$"]["name"](area.a);
out center tags;`;

async function fetchElements() {
    let lastError;
    for (const url of ENDPOINTS) {
        try {
            const res = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "humsafar-college-seed/1.0" },
                body: "data=" + encodeURIComponent(QUERY),
            });
            if (!res.ok) throw new Error(`${url} answered ${res.status}`);
            return (await res.json()).elements || [];
        } catch (err) {
            lastError = err;
            console.error(`Overpass failed (${err.message}), trying the next server...`);
        }
    }
    throw lastError;
}

// OSM element -> { name, city, lat, lng } or null when it has no name or position.
export function toCollege(el) {
    const tags = el.tags || {};
    const name = (tags["name:en"] || tags.name || "").trim();
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (!name || typeof lat !== "number" || typeof lng !== "number") return null;
    const city = tags["addr:city"] || tags["addr:suburb"] || tags["addr:district"] || tags["addr:subdistrict"] || "";
    return { name, city: city.trim(), lat, lng };
}

const insert = process.argv.includes("--insert");

const elements = await fetchElements();
const byName = new Map();
let noName = 0;
let duplicates = 0;
for (const el of elements) {
    const c = toCollege(el);
    if (!c) {
        noName++;
        continue;
    }
    const key = normalizeName(c.name);
    if (!key) {
        noName++;
    } else if (byName.has(key)) {
        duplicates++;
    } else {
        byName.set(key, c);
    }
}

await mongoose.connect(process.env.MONGODB_URI, process.env.MONGODB_DB ? { dbName: process.env.MONGODB_DB } : {});
const have = new Set((await College.find({}, "normalizedName")).map((c) => c.normalizedName));
const fresh = [...byName].filter(([key]) => !have.has(key));

console.log(`OpenStreetMap returned ${elements.length} places in Gujarat.`);
console.log(`  skipped, no name or position: ${noName}`);
console.log(`  skipped, same name as another entry: ${duplicates}`);
console.log(`  already in the database: ${byName.size - fresh.length}`);
console.log(`  new colleges: ${fresh.length}`);
console.log("\n20 sample names:");
const step = Math.max(1, Math.floor(fresh.length / 20));
fresh.filter((_, i) => i % step === 0).slice(0, 20).forEach(([, c]) => console.log(`  - ${c.name}${c.city ? `, ${c.city}` : ""}`));

if (!insert) {
    console.log("\nPreview only. Nothing was written. Run again with --insert to add them.");
} else if (fresh.length) {
    const docs = fresh.map(([, c]) => ({
        name: c.name,
        city: c.city,
        location: { type: "Point", coordinates: [c.lng, c.lat] },
        status: "approved",
    }));
    const result = await College.insertMany(docs, { ordered: false }).catch((err) => {
        if (!err.insertedDocs) throw err; // a few may collide with a college added a moment ago
        return err.insertedDocs;
    });
    console.log(`\nInserted ${result.length} colleges.`);
    console.log(`Linked ${await linkLegacyColleges()} existing profiles to a college by name.`);
}
await mongoose.disconnect();
