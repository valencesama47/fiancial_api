import { notFound, reply } from "@egide-js/core";
import { z } from "zod";
import type { Guard } from "@egide-js/express";

import type { ApiUser } from "../egide.ts";
import { withDomainErrors } from "../errors.ts";
import { isMember } from "../services/group.service.ts";
import {
    createExpense,
    deleteExpense,
    getExpenseById,
    listGroupExpenses,
} from "../services/expense.service.ts";

const id = z.string().max(64);

export function registerExpenseRoutes(guard: Guard<ApiUser>): void {
    guard.post(
        "/",
        {
            who: ({ user, input }) => isMember(input.body.groupId, user.id),
            input: {
                body: z.strictObject({
                    groupId: id,
                    description: z.string().trim().min(1).max(200),
                    amountCents: z.number().int().positive().max(1_000_000_000),
                    paidBy: id,
                    participants: z.array(id).min(1).max(50),
                }),
            },
        },
        withDomainErrors(({ user, input }) =>
            reply({ status: 201, body: createExpense(input.body, user.id) }),
        ),
    );

    guard.get(
        "/",
        {
            who: ({ user, input }) => isMember(input.query.groupId, user.id),
            input: {
                query: z.strictObject({
                    groupId: id,
                    limit: z.coerce.number().int().min(1).max(100).default(20),
                    offset: z.coerce.number().int().min(0).default(0),
                }),
            },
        },
        ({ input }) => listGroupExpenses(input.query.groupId, input.query.limit, input.query.offset),
    );

    guard.delete(
        "/:id",
        {
            who: ({ user, input }) => {
                const expense = getExpenseById(input.params.id);
                return expense !== undefined && isMember(expense.groupId, user.id);
            },
            input: { params: z.strictObject({ id }) },
        },
        ({ input }) => {
            if (!getExpenseById(input.params.id)) return notFound();
            deleteExpense(input.params.id);
            return reply({ status: 204 });
        },
    );
}
