import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import express from "express";
import { errorHandler, guardProcess, mountBodyParsers, notFoundApi, requestLogger, securityHeaders } from "./http.js";
import { createLimiter, rateLimit } from "./rateLimit.js";

const fakeRes = () => {
    const res = new EventEmitter();
    Object.assign(res, {
        statusCode: 200, headers: {}, headersSent: false,
        set(k, v) { if (typeof k === "string") this.headers[k] = v; else Object.assign(this.headers, k); return this; },
        status(c) { this.statusCode = c; return this; },
        json(b) { this.body = b; return this; },
    });
    return res;
};

test("security headers are set, HSTS only in production", () => {
    const res = fakeRes();
    securityHeaders({ NODE_ENV: "development" })({}, res, () => {});
    assert.equal(res.headers["X-Content-Type-Options"], "nosniff");
    assert.equal(res.headers["X-Frame-Options"], "DENY");
    assert.equal(res.headers["Referrer-Policy"], "no-referrer");
    assert.equal(res.headers["Strict-Transport-Security"], undefined);
    const prod = fakeRes();
    securityHeaders({ NODE_ENV: "production" })({}, prod, () => {});
    assert.match(prod.headers["Strict-Transport-Security"], /max-age/);
});

test("the error handler answers JSON and never leaks the error text", () => {
    const logged = [];
    const handle = errorHandler((...a) => logged.push(a.join(" ")));
    const req = { method: "POST", originalUrl: "/api/rides?token=secret" };

    let res = fakeRes();
    handle(new Error("E11000 duplicate key {secret: 1}"), req, res, () => {});
    assert.equal(res.statusCode, 500);
    assert.ok(!JSON.stringify(res.body).includes("E11000"));
    assert.ok(logged[0].includes("/api/rides") && !logged[0].includes("secret=") && !logged[0].includes("token"));

    res = fakeRes();
    handle(Object.assign(new Error("x"), { type: "entity.too.large" }), req, res, () => {});
    assert.equal(res.statusCode, 413);
    res = fakeRes();
    handle(Object.assign(new Error("x"), { type: "entity.parse.failed" }), req, res, () => {});
    assert.equal(res.statusCode, 400);

    // if the answer was already started, hand it on instead of writing again
    res = fakeRes();
    res.headersSent = true;
    let passed;
    handle(new Error("late"), req, res, (e) => (passed = e));
    assert.equal(passed.message, "late");
});

test("unknown API paths get a JSON 404", () => {
    const res = fakeRes();
    notFoundApi({}, res);
    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.body, { error: "Not found" });
});

test("the request log has method, path, status and time, and nothing else", () => {
    const lines = [];
    let t = 1000;
    const log = requestLogger((l) => lines.push(l), () => (t += 7));
    const res = fakeRes();
    res.statusCode = 201;
    log({ method: "POST", originalUrl: "/api/rides?email=a@b.c" }, res, () => {});
    res.emit("finish");
    assert.deepEqual(lines, ["POST /api/rides 201 7ms"]);

    const health = fakeRes();
    log({ method: "GET", originalUrl: "/health" }, health, () => {});
    health.emit("finish");
    assert.equal(lines.length, 1); // health checks are not logged
});

test("a stray rejection or exception is logged, not thrown", () => {
    const proc = new EventEmitter();
    const logged = [];
    guardProcess(proc, (...a) => logged.push(a.join(" ")));
    proc.emit("unhandledRejection", new Error("boom"));
    proc.emit("uncaughtException", new Error("bang"));
    assert.equal(logged.length, 2);
});

test("the rate limiter allows `max` in a window, then says how long to wait, then resets", () => {
    let t = 0;
    const limiter = createLimiter({ max: 3, windowMs: 60_000, now: () => t });
    for (let i = 0; i < 3; i++) assert.equal(limiter.check("a").ok, true);
    const refused = limiter.check("a");
    assert.equal(refused.ok, false);
    assert.equal(refused.retryAfterSec, 60);
    assert.equal(limiter.check("b").ok, true, "other people are not affected");
    t = 30_000;
    assert.equal(limiter.check("a").retryAfterSec, 30);
    t = 60_000;
    assert.equal(limiter.check("a").ok, true, "a new window starts");
});

test("the limiter middleware answers 429 with Retry-After, keyed by signed-in person", () => {
    let t = 0;
    const mw = rateLimit({ max: 2, windowMs: 3_600_000, now: () => t });
    const run = (uid) => {
        const res = fakeRes();
        let passed = false;
        mw({ user: { uid }, ip: "1.1.1.1" }, res, () => (passed = true));
        return { res, passed };
    };
    assert.equal(run("u1").passed, true);
    assert.equal(run("u1").passed, true);
    const third = run("u1");
    assert.equal(third.passed, false);
    assert.equal(third.res.statusCode, 429);
    assert.equal(third.res.body.code, "rate_limited");
    assert.equal(third.res.headers["Retry-After"], "3600");
    assert.equal(run("u2").passed, true, "same address, different person: separate count");
});

test("body limits: 100 KB for ordinary routes, 3 MB for ID photos, bad JSON is a clean 400", async () => {
    const app = express();
    mountBodyParsers(app);
    app.post("/api/rides", (req, res) => res.json({ ok: true }));
    app.post("/api/verification/id-photo", (req, res) => res.json({ ok: true }));
    app.use("/api", notFoundApi);
    app.use(errorHandler(() => {}));
    const server = await new Promise((ok) => { const s = app.listen(0, () => ok(s)); });
    const base = `http://localhost:${server.address().port}`;
    const post = (path, body) => fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json" }, body });
    try {
        const big = JSON.stringify({ x: "a".repeat(200 * 1024) });
        assert.equal((await post("/api/rides", big)).status, 413);
        assert.equal((await post("/api/verification/id-photo", big)).status, 200);
        assert.equal((await post("/api/verification/id-photo", JSON.stringify({ x: "a".repeat(4 * 1024 * 1024) }))).status, 413);
        const bad = await post("/api/rides", "{not json");
        assert.equal(bad.status, 400);
        assert.match((await bad.json()).error, /valid JSON/);
        assert.equal((await fetch(base + "/api/nothing-here")).status, 404);
    } finally {
        server.close();
    }
});
