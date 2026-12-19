import { reply } from "@egide-js/core";

// Egide turns any thrown value into a 500, so domain errors are converted to replies here.
const STATUS = {
    EMAIL_ALREADY_EXISTS: 409,
    INVALID_CREDENTIALS: 401,
    NOT_FOUND: 404,
    ALREADY_MEMBER: 409,
    NOT_A_MEMBER: 422,
    INVALID_SPLIT: 422,
} as const;

export type ErrorCode = keyof typeof STATUS;

export class DomainError extends Error {
    readonly code: ErrorCode;

    constructor(code: ErrorCode) {
        super(code);
        this.code = code;
    }
}

export function withDomainErrors<C>(
    handler: (ctx: C) => unknown,
): (ctx: C) => Promise<unknown> {
    return async (ctx) => {
        try {
            return await handler(ctx);
        } catch (error) {
            if (error instanceof DomainError) {
                return reply({
                    status: STATUS[error.code],
                    body: { error: error.code },
                });
            }
            throw error;
        }
    };
}
