# financial_api

A small shared-expenses API (groups, expenses, who owes whom). Its main purpose is to exercise [Egide](https://github.com/valencesama47/Egide), the access control, input validation and rate limiting package for Node.js APIs.

Data lives in memory and is lost on restart. There is no database on purpose.

## Stack

- Node.js 24+ (runs TypeScript directly, no build step)
- Express 5, Zod 4
- `@egide-js/core` and `@egide-js/express` for every route
- bcrypt for password hashing
- `node:test` for tests

## Getting started

```sh
npm install
cp .env.example .env   # then set EGIDE_HASH_KEY (32 bytes minimum)
npm run dev
```

The server listens on `PORT` (3000 by default).

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port, default 3000 |
| `EGIDE_HASH_KEY` | Key used to hash actors in egide logs, at least 32 bytes, required |
| `EGIDE_MODE` | `enforce` (default) or `observe`. `observe` logs rate limit overruns instead of answering 429. Access rules and input validation apply in both modes |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start with file watching |
| `npm test` | Run all tests |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint, including the egide `no-unguarded-route` rule |

## API

All routes except `register` and `login` need `Authorization: Bearer <token>`.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/api/auth/register` | 201, 409 if the email exists. 10 per minute |
| POST | `/api/auth/login` | Returns a token valid 7 days. 5 per minute |
| GET | `/api/auth/me` | Current user id |
| POST | `/api/auth/logout` | 204, revokes the token |
| POST | `/api/groups` | Create a group, you become a member |
| GET | `/api/groups` | Groups you belong to |
| GET | `/api/groups/:id` | Members only |
| POST | `/api/groups/:id/members` | Add a user by id, members only |
| GET | `/api/groups/:id/balances` | Balances and simplified transfers |
| POST | `/api/expenses` | Equal split between participants |
| GET | `/api/expenses?groupId=&limit=&offset=` | Paginated, newest first |
| DELETE | `/api/expenses/:id` | Group members only |

Amounts are integers in cents. A request refused by an access rule gets the same 404 as an unknown route.

Errors have the shape `{ "error": "CODE" }`. See [guide.md](guide.md) for examples and for how Egide is used here.

## Layout

```
src/
  app.ts, server.ts     express app and entrypoint
  egide.ts              egide instance and identify()
  errors.ts             domain errors mapped to replies
  routes/               one file per guard prefix
  services/             business logic, no http
  types/, data.ts       models and in-memory stores
```
