import { reply } from "@egide-js/core";
import { z } from "zod";
import type { Guard } from "@egide-js/express";

import type { ApiUser } from "../egide.ts";
import { withDomainErrors } from "../errors.ts";
import { addMember, createGroup, getGroupById, getUserGroups, isMember } from "../services/group.service.ts";
import { computeBalances, simplifyDebts } from "../services/balance.service.ts";

const groupParams = z.strictObject({ id: z.string().max(64) });

export function registerGroupRoutes(guard: Guard<ApiUser>): void {
    guard.post(
        "/",
        {
            who: () => true,
            input: { body: z.strictObject({ name: z.string().trim().min(1).max(80) }) },
        },
        ({ user, input }) => reply({ status: 201, body: createGroup(input.body.name, user.id) }),
    );

    guard.get("/", { who: () => true }, ({ user }) => getUserGroups(user.id));

    guard.get(
        "/:id",
        {
            who: ({ user, input }) => isMember(input.params.id, user.id),
            input: { params: groupParams },
        },
        ({ input }) => getGroupById(input.params.id),
    );

    guard.post(
        "/:id/members",
        {
            who: ({ user, input }) => isMember(input.params.id, user.id),
            input: {
                params: groupParams,
                body: z.strictObject({ userId: z.string().max(64) }),
            },
        },
        withDomainErrors(({ input }) => addMember(input.params.id, input.body.userId)),
    );

    guard.get(
        "/:id/balances",
        {
            who: ({ user, input }) => isMember(input.params.id, user.id),
            input: { params: groupParams },
        },
        ({ input }) => {
            const balances = computeBalances(input.params.id);

            return {
                balances: Object.fromEntries(balances),
                transfers: simplifyDebts(balances),
            };
        },
    );
}
