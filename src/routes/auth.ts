import { reply } from "@egide-js/core";
import { z } from "zod";
import type { Guard } from "@egide-js/express";

import type { ApiUser } from "../egide.ts";
import { withDomainErrors } from "../errors.ts";
import { register, login, logout } from "../services/auth.service.ts";

export function registerAuthRoutes(guard: Guard<ApiUser>): void {
    guard.post(
        "/register",
        {
            who: "public",
            input: {
                body: z.strictObject({
                    email: z.email(),
                    password: z.string().min(6).max(72),
                }),
            },
            limit: { max: 10, per: "1m" },
        },
        withDomainErrors(async ({ input }) => {
            const user = await register(input.body.email, input.body.password);

            return reply({
                status: 201,
                body: { id: user.id, email: user.email, createdAt: user.createdAt },
            });
        }),
    );

    guard.post(
        "/login",
        {
            who: "public",
            input: {
                body: z.strictObject({
                    email: z.email(),
                    password: z.string().min(1).max(72),
                }),
            },
            limit: { max: 5, per: "1m" },
        },
        withDomainErrors(async ({ input }) => {
            const token = await login(input.body.email, input.body.password);

            return { token, tokenType: "Bearer" };
        }),
    );

    guard.get("/me", { who: () => true }, ({ user }) => ({ userId: user.id }));

    guard.post("/logout", { who: () => true }, ({ user }) => {
        logout(user.token);
        return reply({ status: 204 });
    });
}
