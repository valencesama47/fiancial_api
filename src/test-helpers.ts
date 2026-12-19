import type { AddressInfo } from "node:net";

process.env.EGIDE_HASH_KEY = "x".repeat(32);
process.env.EGIDE_MODE = "enforce";

const { default: app } = await import("./app.ts");

const server = app.listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

export function stopServer(): void {
    server.close();
}

export async function call(method: string, path: string, token?: string, body?: unknown) {
    const response = await fetch(base + path, {
        method,
        headers: {
            ...(body === undefined ? {} : { "content-type": "application/json" }),
            ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();

    return { status: response.status, json: text ? JSON.parse(text) : undefined };
}

export async function signUp(email: string) {
    const created = await call("POST", "/api/auth/register", undefined, { email, password: "secret123" });
    const login = await call("POST", "/api/auth/login", undefined, { email, password: "secret123" });

    return { id: created.json.id as string, token: login.json.token as string };
}
