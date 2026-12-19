import { expenses } from "../data.ts";
import type { Expense } from "../types/expense.ts";

export interface Transfer {
    from: string;
    to: string;
    amountCents: number;
}

// Equal split in integer cents: the remainder goes one cent at a time to the first participants.
function shares(expense: Expense): Map<string, number> {
    const count = expense.participants.length;
    const base = Math.floor(expense.amountCents / count);
    const remainder = expense.amountCents % count;

    return new Map(
        expense.participants.map((id, index) => [id, base + (index < remainder ? 1 : 0)]),
    );
}

// Positive: the member is owed money. Negative: the member owes money.
export function computeBalances(groupId: string): Map<string, number> {
    const balances = new Map<string, number>();

    for (const expense of expenses.values()) {
        if (expense.groupId !== groupId) continue;

        balances.set(expense.paidBy, (balances.get(expense.paidBy) ?? 0) + expense.amountCents);

        for (const [id, share] of shares(expense)) {
            balances.set(id, (balances.get(id) ?? 0) - share);
        }
    }

    return balances;
}

// Greedy matching of the biggest debtor with the biggest creditor.
export function simplifyDebts(balances: Map<string, number>): Transfer[] {
    const debtors = [...balances].filter(([, v]) => v < 0).map(([id, v]) => ({ id, left: -v }));
    const creditors = [...balances].filter(([, v]) => v > 0).map(([id, v]) => ({ id, left: v }));
    const transfers: Transfer[] = [];

    while (debtors.length > 0 && creditors.length > 0) {
        debtors.sort((a, b) => b.left - a.left);
        creditors.sort((a, b) => b.left - a.left);

        const debtor = debtors[0]!;
        const creditor = creditors[0]!;
        const amountCents = Math.min(debtor.left, creditor.left);

        transfers.push({ from: debtor.id, to: creditor.id, amountCents });
        debtor.left -= amountCents;
        creditor.left -= amountCents;

        if (debtor.left === 0) debtors.shift();
        if (creditor.left === 0) creditors.shift();
    }

    return transfers;
}
