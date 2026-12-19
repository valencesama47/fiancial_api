import assert from "node:assert/strict";
import { after, test } from "node:test";

import { call, signUp, stopServer } from "./test-helpers.ts";

after(() => stopServer());

test("groups, expenses and balances end to end", async () => {
    const alice = await signUp("alice@example.com");
    const bob = await signUp("bob@example.com");
    const eve = await signUp("eve@example.com");

    const group = await call("POST", "/api/groups", alice.token, { name: "Trip" });
    assert.equal(group.status, 201);
    const groupId = group.json.id as string;

    assert.equal((await call("GET", `/api/groups/${groupId}`, bob.token)).status, 404);
    assert.equal((await call("POST", `/api/groups/${groupId}/members`, alice.token, { userId: bob.id })).status, 200);
    assert.equal((await call("POST", `/api/groups/${groupId}/members`, alice.token, { userId: bob.id })).status, 409);
    assert.equal((await call("GET", `/api/groups/${groupId}`, bob.token)).status, 200);
    assert.equal((await call("GET", "/api/groups", bob.token)).json.length, 1);

    const outsider = await call("POST", "/api/expenses", eve.token, {
        groupId, description: "x", amountCents: 100, paidBy: eve.id, participants: [eve.id],
    });
    assert.equal(outsider.status, 404);

    const notMember = await call("POST", "/api/expenses", alice.token, {
        groupId, description: "x", amountCents: 100, paidBy: alice.id, participants: [eve.id],
    });
    assert.equal(notMember.status, 422);

    const expense = await call("POST", "/api/expenses", alice.token, {
        groupId, description: "Hotel", amountCents: 9000, paidBy: alice.id, participants: [alice.id, bob.id],
    });
    assert.equal(expense.status, 201);

    const list = await call("GET", `/api/expenses?groupId=${groupId}`, bob.token);
    assert.equal(list.json.length, 1);

    const balances = await call("GET", `/api/groups/${groupId}/balances`, bob.token);
    assert.deepEqual(balances.json.transfers, [{ from: bob.id, to: alice.id, amountCents: 4500 }]);

    assert.equal((await call("DELETE", `/api/expenses/${expense.json.id}`, eve.token)).status, 404);
    assert.equal((await call("DELETE", `/api/expenses/${expense.json.id}`, bob.token)).status, 204);
});
