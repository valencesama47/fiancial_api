import { randomBytes } from "node:crypto";
import { expenses, groups } from "../data.ts";
import { DomainError } from "../errors.ts";
import type { Expense } from "../types/expense.ts";

export interface NewExpense {
    groupId: string;
    description: string;
    amountCents: number;
    paidBy: string;
    participants: string[];
}

export function createExpense(input: NewExpense, createdBy: string): Expense {
    const group = groups.get(input.groupId);

    if (!group) {
        throw new DomainError("NOT_FOUND");
    }

    const everyoneInGroup = [input.paidBy, ...input.participants].every((id) =>
        group.members.includes(id),
    );

    if (!everyoneInGroup) {
        throw new DomainError("NOT_A_MEMBER");
    }

    if (new Set(input.participants).size !== input.participants.length) {
        throw new DomainError("INVALID_SPLIT");
    }

    const expense: Expense = {
        id: `exp_${randomBytes(12).toString("hex")}`,
        ...input,
        createdBy,
        createdAt: new Date(),
    };

    expenses.set(expense.id, expense);

    return expense;
}

export function listGroupExpenses(groupId: string, limit: number, offset: number): Expense[] {
    return [...expenses.values()]
        .filter((expense) => expense.groupId === groupId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(offset, offset + limit);
}

export function getExpenseById(id: string): Expense | undefined {
    return expenses.get(id);
}

export function deleteExpense(id: string): void {
    expenses.delete(id);
}
