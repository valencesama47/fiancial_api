import express from "express";
import { createSecurity } from "./egide.ts";
import { registerAuthRoutes } from "./routes/auth.ts";
import { registerGroupRoutes } from "./routes/groups.ts";
import { registerExpenseRoutes } from "./routes/expenses.ts";

const app = express();

//créer une instance egide
const egide = createSecurity();

const authGuard = egide.guard({
    prefix: "/api/auth",
});

const groupsGuard = egide.guard({
    prefix: "/api/groups",
});

const expensesGuard = egide.guard({
    prefix: "/api/expenses",
});

//register routes
registerAuthRoutes(authGuard);
registerGroupRoutes(groupsGuard);
registerExpenseRoutes(expensesGuard);

//install egide
egide.install(app);

export default app;