import { test } from "node:test";
import assert from "node:assert/strict";
import { isCollegeEmail, parseIdPhoto, cleanReason, ID_PHOTO_MAX_BYTES } from "./verification.js";

test("college domains are recognised", () => {
    assert.equal(isCollegeEmail("a@ljku.edu.in"), true);
    assert.equal(isCollegeEmail("a@gtu.ac.in"), true);
    assert.equal(isCollegeEmail("a@mit.edu"), true);
});

test("ordinary email is not", () => {
    assert.equal(isCollegeEmail("a@gmail.com"), false);
    assert.equal(isCollegeEmail("a@notedu.com"), false);
    assert.equal(isCollegeEmail(""), false);
});

test("extra domains come from the environment", () => {
    process.env.VERIFIED_EMAIL_DOMAINS = "mycollege.org";
    assert.equal(isCollegeEmail("a@mycollege.org"), true);
    assert.equal(isCollegeEmail("a@mail.mycollege.org"), true);
    delete process.env.VERIFIED_EMAIL_DOMAINS;
});

// ---- ID photo checks ----
const jpeg = (size = 1000) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(size, 7)]);
const png = (size = 1000) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(size, 7)]);
const url = (type, buf) => `data:${type};base64,${buf.toString("base64")}`;

test("a real JPEG or PNG is accepted", () => {
    assert.equal(parseIdPhoto(url("image/jpeg", jpeg())).contentType, "image/jpeg");
    assert.equal(parseIdPhoto(url("image/png", png())).contentType, "image/png");
});

test("other types are refused: gif, pdf, text, nothing", () => {
    for (const bad of [url("image/gif", jpeg()), url("application/pdf", jpeg()), "hello", "", undefined, null, 42]) {
        assert.throws(() => parseIdPhoto(bad), /JPEG or PNG/);
    }
});

test("a renamed file is refused: the bytes must match the type", () => {
    assert.throws(() => parseIdPhoto(url("image/jpeg", png())), /real JPEG or PNG/);
    assert.throws(() => parseIdPhoto(url("image/png", jpeg())), /real JPEG or PNG/);
    assert.throws(() => parseIdPhoto(url("image/jpeg", Buffer.from("<script>alert(1)</script>".repeat(20)))), /real JPEG or PNG/);
});

test("too big is refused, and a tiny file is refused", () => {
    assert.throws(() => parseIdPhoto(url("image/jpeg", jpeg(ID_PHOTO_MAX_BYTES + 1))), /too large/);
    assert.doesNotThrow(() => parseIdPhoto(url("image/jpeg", jpeg(ID_PHOTO_MAX_BYTES - 10))));
    assert.throws(() => parseIdPhoto(url("image/jpeg", Buffer.from([0xff, 0xd8, 0xff]))), /real JPEG or PNG/);
});

test("a rejection needs a short real reason", () => {
    assert.equal(cleanReason("  photo   is blurry "), "photo is blurry");
    for (const bad of ["", "  ", "no", undefined, "x".repeat(201)]) assert.throws(() => cleanReason(bad), /reason/);
});
