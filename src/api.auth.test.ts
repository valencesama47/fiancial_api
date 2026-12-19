import assert from "node:assert/strict";
import { after, test } from "node:test";

import { call, signUp, stopServer } from "./test-helpers.ts";

after(() => stopServer());

test("register conflicts and bad credentials map to 409 and 401", async () => {
    await signUp("dup@example.com");

    const dup = await call("POST", "/api/auth/register", undefined, { email: "DUP@example.com", password: "secret123" });
    const bad = await call("POST", "/api/auth/login", undefined, { email: "dup@example.com", password: "nope-nope" });

    assert.equal(dup.status, 409);
    assert.equal(bad.status, 401);
});

test("unknown body keys are rejected", async () => {
    const response = await call("POST", "/api/auth/register", undefined, {
        email: "extra@example.com",
        password: "secret123",
        isAdmin: true,
    });

    assert.equal(response.status, 400);
});

test("logout revokes the token", async () => {
    const { token } = await signUp("logout@example.com");

    assert.equal((await call("GET", "/api/auth/me", token)).status, 200);
    assert.equal((await call("POST", "/api/auth/logout", token)).status, 204);
    assert.equal((await call("GET", "/api/auth/me", token)).status, 401);
});
