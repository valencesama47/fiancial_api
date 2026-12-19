import type { User } from "./types/user.ts";
import type { Session } from "./types/session.ts";
import type { Group } from "./types/group.ts";
import type { Expense } from "./types/expense.ts";

// In-memory stores: this API only exists to exercise egide.
export const users = new Map<string, User>();
export const sessions = new Map<string, Session>();
export const groups = new Map<string, Group>();
export const expenses = new Map<string, Expense>();
