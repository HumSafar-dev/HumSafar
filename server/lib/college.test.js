import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeName, similarity, findDuplicate } from "./college.js";

test("normalizeName lowercases and drops punctuation and extra spaces", () => {
    assert.equal(normalizeName("  St. Xavier's   College (Autonomous) "), "st xaviers college autonomous");
    assert.equal(normalizeName("L.J. Institute of Engineering & Technology"), "l j institute of engineering and technology");
    assert.equal(normalizeName("GANPAT-University"), "ganpat university");
    assert.equal(normalizeName(""), "");
});

test("similarity: same names are 1, unrelated are low, near-spellings are high", () => {
    assert.equal(similarity("Ganpat University", "ganpat  university."), 1);
    assert.ok(similarity("Ganpat University", "Ganpat University Kherva") >= 0.75);
    assert.ok(similarity("Ganpat University", "Nirma University") < 0.75);
});

const base = { name: "Nirma University", lat: 23.1285, lng: 72.5445 };
const existing = [{ name: "Nirma University", normalizedName: "nirma university", lat: 23.1285, lng: 72.5445 }];

test("same normalized name is a duplicate, even far away", () => {
    assert.equal(findDuplicate({ name: "NIRMA  university.", lat: 21, lng: 73 }, existing), existing[0]);
});

test("very similar name within 300 m is a duplicate", () => {
    const near = { name: "Nirma University Ahmedabad", lat: 23.1295, lng: 72.5445 }; // ~110 m
    assert.equal(findDuplicate(near, existing), existing[0]);
});

test("similar name but far away is not a duplicate", () => {
    assert.equal(findDuplicate({ name: "Nirma University Ahmedabad", lat: 23.2, lng: 72.6 }, existing), null);
});

test("different name close by is not a duplicate", () => {
    assert.equal(findDuplicate({ name: "Pandit Deendayal Energy University", lat: 23.1286, lng: 72.5446 }, existing), null);
});

test("works without a precomputed normalizedName", () => {
    assert.ok(findDuplicate(base, [{ name: "Nirma University", lat: 1, lng: 1 }]));
});
