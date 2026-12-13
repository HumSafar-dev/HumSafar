import { test } from "node:test";
import assert from "node:assert/strict";
import { isCollegeEmail } from "./verification.js";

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
