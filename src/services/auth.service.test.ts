import assert from "node:assert/strict";
import { test } from "node:test";

import { identifyToken, login, register } from "./auth.service.ts";

test("login returns a token for valid credentials", async () => {
    await register("login@example.com", "secret123");

    const token = await login("login@example.com", "secret123");

    assert.equal(typeof token, "string");
    assert.ok(token.length > 0);
    assert.equal(identifyToken(token)?.email, "login@example.com");
});

test("login rejects a wrong password", async () => {
    await register("wrong-password@example.com", "secret123");

    await assert.rejects(
        login("wrong-password@example.com", "not-the-password"),
        { code: "INVALID_CREDENTIALS" },
    );
});

test("login rejects an unknown email", async () => {
    await assert.rejects(
        login("nobody@example.com", "secret123"),
        { code: "INVALID_CREDENTIALS" },
    );
});
