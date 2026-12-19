import assert from "node:assert/strict";
import { after, test } from "node:test";

import { call, stopServer } from "./test-helpers.ts";

after(() => stopServer());

test("login is rate limited per route", async () => {
    const statuses: number[] = [];

    for (let i = 0; i < 7; i++) {
        statuses.push((await call("POST", "/api/auth/login", undefined, { email: "rl@example.com", password: "whatever" })).status);
    }

    assert.equal(statuses.at(-1), 429);
});
