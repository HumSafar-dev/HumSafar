import { test } from "node:test";
import assert from "node:assert/strict";
import { allowedOrigins } from "./config.js";

test("dev always allows localhost", () => {
    assert.deepEqual(allowedOrigins({}), ["http://localhost:3000", "http://127.0.0.1:3000"]);
});

test("CLIENT_ORIGIN can list several addresses; spaces and trailing slashes are ignored", () => {
    const env = { NODE_ENV: "production", CLIENT_ORIGIN: " https://a.onrender.com/ , https://humsafar.tech" };
    assert.deepEqual(allowedOrigins(env), ["https://a.onrender.com", "https://humsafar.tech"]);
});

test("production does not add localhost", () => {
    assert.deepEqual(allowedOrigins({ NODE_ENV: "production" }), []);
});

test("the older CORS_ORIGIN name still works, and CLIENT_ORIGIN wins", () => {
    assert.deepEqual(allowedOrigins({ NODE_ENV: "production", CORS_ORIGIN: "https://old.example" }), ["https://old.example"]);
    assert.deepEqual(allowedOrigins({ NODE_ENV: "production", CORS_ORIGIN: "https://old.example", CLIENT_ORIGIN: "https://new.example" }), ["https://new.example"]);
});

test("no duplicates", () => {
    assert.deepEqual(allowedOrigins({ CLIENT_ORIGIN: "http://localhost:3000" }), ["http://localhost:3000", "http://127.0.0.1:3000"]);
});
