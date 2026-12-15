import { test } from "node:test";
import assert from "node:assert/strict";
import { adminEmails, isAdminEmail, adminOnly, requireAdmin } from "./admin.js";
import adminRouter from "../routes/admin.js";

const call = (req) => {
    const out = { nexted: false };
    adminOnly(req, { status: (c) => ({ json: (b) => Object.assign(out, { code: c, body: b }) }) }, () => (out.nexted = true));
    return out;
};
const as = (email, emailVerified = true) => ({ user: { emailVerified }, me: { email } });

test("empty or missing ADMIN_EMAILS means nobody is admin", () => {
    assert.deepEqual(adminEmails({}), []);
    assert.deepEqual(adminEmails({ ADMIN_EMAILS: "" }), []);
    assert.deepEqual(adminEmails({ ADMIN_EMAILS: " , ,, " }), []);
    assert.equal(isAdminEmail("a@b.com", {}), false);
    assert.equal(isAdminEmail("", { ADMIN_EMAILS: "" }), false);
    assert.equal(isAdminEmail(undefined, { ADMIN_EMAILS: "a@b.com" }), false);
});

test("only listed emails are admins, ignoring case and spaces", () => {
    const env = { ADMIN_EMAILS: " Boss@Example.com , second@example.com " };
    assert.equal(isAdminEmail("boss@example.com", env), true);
    assert.equal(isAdminEmail("SECOND@example.com", env), true);
    assert.equal(isAdminEmail("eve@example.com", env), false);
    assert.equal(isAdminEmail("boss@example.com.evil.com", env), false);
});

test("adminOnly refuses a non-admin with 403 (also when ADMIN_EMAILS is empty)", () => {
    delete process.env.ADMIN_EMAILS;
    assert.equal(call(as("eve@example.com")).code, 403);
    process.env.ADMIN_EMAILS = "";
    assert.equal(call(as("eve@example.com")).code, 403);
    process.env.ADMIN_EMAILS = "boss@example.com";
    const out = call(as("eve@example.com"));
    assert.equal(out.code, 403);
    assert.equal(out.nexted, false);
});

test("adminOnly lets a listed admin through, but not with an unverified sign-in email", () => {
    process.env.ADMIN_EMAILS = "boss@example.com";
    assert.equal(call(as("boss@example.com")).nexted, true);
    assert.equal(call(as("boss@example.com", false)).code, 403);
    assert.equal(call({ user: { emailVerified: true } }).code, 403); // no profile
});

test("every route in the admin router sits behind the admin gate", () => {
    const stack = adminRouter.stack;
    const gate = stack.findIndex((l) => l.handle === adminOnly);
    assert.ok(gate > -1, "the router must use adminOnly");
    const firstRoute = stack.findIndex((l) => l.route);
    assert.ok(firstRoute > gate, "no route may be registered before the gate");
    const routes = stack.filter((l) => l.route);
    assert.ok(routes.length >= 8, "expected the admin routes to be registered");
    assert.equal(requireAdmin.at(-1), adminOnly);
});
