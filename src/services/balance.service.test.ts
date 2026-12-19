import assert from "node:assert/strict";
import { test } from "node:test";

import { expenses } from "../data.ts";
import { computeBalances, simplifyDebts } from "./balance.service.ts";

function addExpense(id: string, amountCents: number, paidBy: string, participants: string[]): void {
    expenses.set(id, {
        id,
        groupId: "g1",
        description: id,
        amountCents,
        paidBy,
        participants,
        createdBy: paidBy,
        createdAt: new Date(),
    });
}

test("balances sum to zero and the remainder cent is spread", () => {
    addExpense("e1", 100, "a", ["a", "b", "c"]);

    const balances = computeBalances("g1");

    assert.equal(balances.get("a"), 100 - 34);
    assert.equal(balances.get("b"), -33);
    assert.equal(balances.get("c"), -33);
    assert.equal([...balances.values()].reduce((sum, v) => sum + v, 0), 0);
});

test("simplifyDebts settles every balance with few transfers", () => {
    const transfers = simplifyDebts(
        new Map([
            ["a", 300],
            ["b", -100],
            ["c", -200],
        ]),
    );

    assert.deepEqual(transfers, [
        { from: "c", to: "a", amountCents: 200 },
        { from: "b", to: "a", amountCents: 100 },
    ]);
});
