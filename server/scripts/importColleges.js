// Import colleges from a CSV (name,city,category) as approved colleges.
//
//   node scripts/importColleges.js            preview: what would be inserted, skipped, or couldn't be located
//   node scripts/importColleges.js --insert   write them
//   node scripts/importColleges.js --file path/to/other.csv
//
// Each row is located with Nominatim (OpenStreetMap): "<name>, <city>, Gujarat, India".
// If that isn't found, the city's centre is used and the row is flagged "approximate".
// If the city isn't found either, the row is skipped. Results are cached in
// scripts/.geocode-cache.json so reruns don't ask again. Safe to run twice.
// The category column is not stored (the College schema has no such field).
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import College from "../models/College.js";
import { normalizeName, findDuplicate } from "../lib/college.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const CACHE_FILE = path.join(here, ".geocode-cache.json");
const USER_AGENT = "HumSafar-college-import/1.0 (student ride-sharing prototype; one-off import)";
const GAP_MS = 1100; // Nominatim allows at most 1 request per second

const insert = process.argv.includes("--insert");
const fileArg = process.argv.indexOf("--file");
const csvPath = fileArg > -1 ? path.resolve(process.argv[fileArg + 1]) : ["gujarat-colleges.csv", "gujarat-colleges-urban.csv"].map((f) => path.join(here, f)).find(fs.existsSync);
if (!csvPath || !fs.existsSync(csvPath)) {
    console.error("CSV not found. Put it at server/scripts/gujarat-colleges.csv or pass --file.");
    process.exit(1);
}

// ---- CSV (simple: commas, optional double quotes) ----
function parseLine(line) {
    const out = [];
    let cur = "";
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (quoted) {
            if (ch === '"' && line[i + 1] === '"') (cur += '"'), i++;
            else if (ch === '"') quoted = false;
            else cur += ch;
        } else if (ch === '"') quoted = true;
        else if (ch === ",") (out.push(cur), (cur = ""));
        else cur += ch;
    }
    out.push(cur);
    return out.map((s) => s.trim());
}
const lines = fs.readFileSync(csvPath, "utf8").replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
const header = parseLine(lines[0]).map((h) => h.toLowerCase());
const col = (n) => header.indexOf(n);
if (col("name") < 0 || col("city") < 0) throw new Error("CSV needs name and city columns");
const rows = lines.slice(1).map((l) => {
    const f = parseLine(l);
    return { name: f[col("name")], city: f[col("city")] };
});

// ---- geocoding with a local cache ----
const cache = fs.existsSync(CACHE_FILE) ? JSON.parse(fs.readFileSync(CACHE_FILE, "utf8")) : {};
let lastCall = 0;
let requests = 0;
async function geocode(query) {
    if (query in cache) return cache[query];
    const wait = lastCall + GAP_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastCall = Date.now();
    requests++;
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
    if (!res.ok) throw new Error(`Nominatim answered ${res.status}`); // not cached: try again next run
    const [hit] = await res.json();
    const point = hit ? { lat: parseFloat(hit.lat), lng: parseFloat(hit.lon) } : null;
    cache[query] = point;
    fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 1));
    return point;
}
const valid = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && !(p.lat === 0 && p.lng === 0);

// ---- work out each row ----
await mongoose.connect(process.env.MONGODB_URI, process.env.MONGODB_DB ? { dbName: process.env.MONGODB_DB } : {});
const existing = (await College.find({}, "name normalizedName location")).map((c) => ({
    name: c.name,
    normalizedName: c.normalizedName,
    lat: c.location.coordinates[1],
    lng: c.location.coordinates[0],
}));
const seen = new Set(existing.map((c) => c.normalizedName));
const precise = existing.filter((c) => valid(c)); // for the "very similar and nearby" check

const toInsert = [];
const approximate = [];
const skipped = []; // city not found, or bad row
const duplicates = [];
for (const row of rows) {
    const key = normalizeName(row.name || "");
    if (!key || !row.city) {
        skipped.push({ ...row, why: "missing name or city" });
        continue;
    }
    if (seen.has(key)) {
        duplicates.push({ ...row, why: "same name already present" });
        continue;
    }
    let point = null;
    let isApprox = false;
    try {
        point = await geocode(`${row.name}, ${row.city}, Gujarat, India`);
        if (!valid(point)) {
            point = await geocode(`${row.city}, Gujarat, India`);
            isApprox = true;
        }
    } catch (err) {
        skipped.push({ ...row, why: `lookup failed: ${err.message}` });
        continue;
    }
    if (!valid(point)) {
        skipped.push({ ...row, why: "city not found" });
        continue;
    }
    // Only exact locations can prove "very similar name, same spot".
    const near = isApprox ? null : findDuplicate({ name: row.name, ...point }, precise);
    if (near) {
        duplicates.push({ ...row, why: `looks like "${near.name}"` });
        continue;
    }
    seen.add(key);
    const entry = { name: row.name, city: row.city, ...point, approximate: isApprox };
    toInsert.push(entry);
    if (isApprox) approximate.push(entry);
    else precise.push({ name: row.name, normalizedName: key, ...point });
}

console.log(`File: ${path.relative(process.cwd(), csvPath)} (${rows.length} rows). Nominatim requests this run: ${requests} (the rest came from the cache).`);
console.log(`\nWould insert: ${toInsert.length}`);
console.log(`  exact location: ${toInsert.length - approximate.length}`);
console.log(`  approximate (city centre): ${approximate.length}`);
console.log(`Skipped as duplicates: ${duplicates.length}`);
console.log(`Couldn't be located / bad rows: ${skipped.length}`);
if (approximate.length) {
    console.log("\nApproximate (name not found on the map, placed at the city centre):");
    approximate.forEach((r) => console.log(`  - ${r.name}, ${r.city}`));
}
if (skipped.length) {
    console.log("\nSkipped (not inserted):");
    skipped.forEach((r) => console.log(`  - ${r.name || "(no name)"}, ${r.city || "(no city)"}: ${r.why}`));
}
if (duplicates.length) {
    console.log("\nDuplicates (not inserted):");
    duplicates.forEach((r) => console.log(`  - ${r.name}, ${r.city}: ${r.why}`));
}

if (!insert) {
    console.log("\nPreview only. Nothing was written. Run again with --insert to add them.");
} else if (toInsert.length) {
    const docs = toInsert.map((r) => ({
        name: r.name,
        city: r.city,
        location: { type: "Point", coordinates: [r.lng, r.lat] },
        status: "approved",
        addedByUid: "import",
    }));
    const done = await College.insertMany(docs, { ordered: false }).catch((err) => {
        if (!err.insertedDocs) throw err; // a few may collide with a college added a moment ago
        return err.insertedDocs;
    });
    console.log(`\nInserted ${done.length} colleges.`);
}
await mongoose.disconnect();
