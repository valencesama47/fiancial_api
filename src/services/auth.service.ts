import { randomBytes, createHash } from "node:crypto";
import bcrypt from "bcrypt";

import { users, sessions } from "../data.ts";
import { DomainError } from "../errors.ts";
import type { User } from "../types/user.ts";

const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

// Compared against when the email is unknown, so both failures cost one bcrypt run.
const DUMMY_HASH = bcrypt.hashSync("dummy-password", 12);

function hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}

function normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
}

function findByEmail(email: string): User | undefined {
    return [...users.values()].find((user) => user.email === email);
}

export async function register(email: string, password: string): Promise<User> {
    const normalizedEmail = normalizeEmail(email);

    if (findByEmail(normalizedEmail)) {
        throw new DomainError("EMAIL_ALREADY_EXISTS");
    }

    const user: User = {
        id: `usr_${randomBytes(12).toString("hex")}`,
        email: normalizedEmail,
        passwordHash: await bcrypt.hash(password, 12),
        createdAt: new Date(),
    };

    users.set(user.id, user);

    return user;
}

export async function login(email: string, password: string): Promise<string> {
    const user = findByEmail(normalizeEmail(email));
    const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

    if (!user || !valid) {
        throw new DomainError("INVALID_CREDENTIALS");
    }

    const token = randomBytes(32).toString("hex");

    sessions.set(hashToken(token), {
        userId: user.id,
        expiredAt: new Date(Date.now() + SESSION_DURATION),
    });

    return token;
}

export function identifyToken(token: string): User | null {
    const tokenHash = hashToken(token);
    const session = sessions.get(tokenHash);

    if (!session) {
        return null;
    }

    if (session.expiredAt.getTime() <= Date.now()) {
        sessions.delete(tokenHash);
        return null;
    }

    return users.get(session.userId) ?? null;
}

export function logout(token: string): void {
    sessions.delete(hashToken(token));
}
