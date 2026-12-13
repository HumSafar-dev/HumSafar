import { test } from "node:test";
import assert from "node:assert/strict";
import { containsPhoneNumber, checkMessage } from "./chatRules.js";

test("catches phone numbers in common shapes", () => {
    for (const t of ["9876543210", "call 98765 43210", "+91-98765-43210", "(987) 654-3210", "98 76 54 32 10", "nine eight seven six five four three two one zero"]) {
        assert.equal(containsPhoneNumber(t), true, t);
    }
});

test("allows normal talk with small numbers and times", () => {
    for (const t of ["see you at 9:30", "gate no 4, 2nd floor", "fare is 120 rupees", "I'm in a 3 seater, leaving 09:00", "two or three of us"]) {
        assert.equal(containsPhoneNumber(t), false, t);
    }
});

test("checkMessage rejects empty, long and phone messages", () => {
    assert.ok(checkMessage("   "));
    assert.ok(checkMessage("x".repeat(501)));
    assert.ok(checkMessage("whatsapp me 9876543210"));
    assert.equal(checkMessage("hi, I'm near the main gate"), null);
});
