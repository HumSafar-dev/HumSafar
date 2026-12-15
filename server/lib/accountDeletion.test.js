import { test } from "node:test";
import assert from "node:assert/strict";
import { tombstone } from "./accountDeletion.js";

test("a deleted account keeps nothing that identifies the person, and stays unique", () => {
    const a = tombstone("6561f0a5c5d4f1a1b2c3d4e5", new Date("2026-12-15T10:00:00Z"));
    const b = tombstone("6561f0a5c5d4f1a1b2c3d4e6");
    assert.equal(a.$set.name, "Deleted user");
    assert.ok(a.$set.email.endsWith("@deleted.invalid"));
    assert.notEqual(a.$set.firebaseUid, b.$set.firebaseUid); // the sign-in id column is unique
    assert.notEqual(a.$set.email, b.$set.email);
    for (const field of ["college", "upiId", "verificationNote"]) assert.equal(a.$set[field], "");
    assert.deepEqual(a.$set.blocked, []);
    assert.equal(a.$set.verificationStatus, "unverified");
    for (const field of ["collegeRef", "consentAt", "consentVersion", "suspendedUntil"]) assert.ok(field in a.$unset, field);
    assert.deepEqual(a.$set.deletedAt, new Date("2026-12-15T10:00:00Z"));
});
