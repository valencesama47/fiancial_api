# Guide

How the API is used, and how Egide is wired in it.

## Quick walkthrough

```sh
BASE=http://localhost:3000

curl -s -X POST $BASE/api/auth/register -H 'content-type: application/json' \
  -d '{"email":"alice@example.com","password":"secret123"}'

curl -s -X POST $BASE/api/auth/login -H 'content-type: application/json' \
  -d '{"email":"alice@example.com","password":"secret123"}'
# {"token":"...","tokenType":"Bearer"}

TOKEN=...   # paste the token

curl -s -X POST $BASE/api/groups -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' -d '{"name":"Trip"}'
```

Add a second user (register and login as bob), then add him to the group:

```sh
curl -s -X POST $BASE/api/groups/$GROUP_ID/members -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' -d '{"userId":"'$BOB_ID'"}'
```

Record an expense of 90.00 paid by alice and shared with bob:

```sh
curl -s -X POST $BASE/api/expenses -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' \
  -d '{"groupId":"'$GROUP_ID'","description":"Hotel","amountCents":9000,
       "paidBy":"'$ALICE_ID'","participants":["'$ALICE_ID'","'$BOB_ID'"]}'

curl -s $BASE/api/groups/$GROUP_ID/balances -H "authorization: Bearer $TOKEN"
# {"balances":{"<alice>":4500,"<bob>":-4500},
#  "transfers":[{"from":"<bob>","to":"<alice>","amountCents":4500}]}
```

A positive balance means the member is owed money.

## Error codes

| Status | Body | When |
| --- | --- | --- |
| 400 | `{"error":"invalid_input"}` | Bad body, query or params, or an unknown key |
| 401 | `{"error":"unauthenticated"}` | Missing, expired or revoked token |
| 401 | `{"error":"INVALID_CREDENTIALS"}` | Wrong email or password |
| 404 | `{"error":"not_found"}` | Unknown route, or an access rule refused you |
| 409 | `{"error":"EMAIL_ALREADY_EXISTS"}` / `ALREADY_MEMBER` | Conflict |
| 422 | `{"error":"NOT_A_MEMBER"}` / `INVALID_SPLIT` | Payer or participant outside the group, duplicate participant |
| 429 | `{"error":"rate_limited"}` | Route or IP limit, with `Retry-After` |
| 500 | `{"error":"internal"}` | Unexpected error |

Lowercase codes come from Egide, uppercase ones from the app.

## How Egide is used

### One guard per prefix

[src/app.ts](src/app.ts) creates a guard for `/api/auth`, `/api/groups` and `/api/expenses`. Every route is declared with `guard.get/post/...` and `egide.install(app)` is called last. Any plain Express route would make `install()` throw at startup.

### Identification

`identify` in [src/egide.ts](src/egide.ts) reads the Bearer token and looks up the session. It returns `{ id, token }`. The token is kept in the user object only because handlers receive nothing but `user` and `input`, and `logout` needs it.

### Access rules (`who`)

Each route declares who may call it:

```ts
guard.get("/:id", {
  who: ({ user, input }) => isMember(input.params.id, user.id),
  input: { params: groupParams },
}, ({ input }) => getGroupById(input.params.id));
```

A refusal is a 404, so a non-member cannot tell a group exists. `who: "public"` is only used for `register` and `login`.

### Input validation

Bodies use `z.strictObject`, so an unknown key is a 400. Egide parses JSON itself: do not add `express.json()`.

### Rate limits

Per route: `login` 5 per minute, `register` 10 per minute. The global IP limit is 300 per minute. Limits on public routes are counted per IP.

### Domain errors

Egide answers 500 to anything thrown. Services throw `DomainError`, and `withDomainErrors` in [src/errors.ts](src/errors.ts) turns it into a reply with the right status.

## Tests

HTTP tests start the real app on a random port with `EGIDE_MODE=enforce`. They are split in separate files because each file runs in its own process, so the in-memory rate limit counters do not leak between them. Shared setup is in [src/test-helpers.ts](src/test-helpers.ts).

## Limits

- Everything is in memory: restart loses all data, and `MemoryStore` is not shared between processes.
- Splits are always equal. Remainder cents go to the first participants.
- Users are found by id when added to a group, there is no search or invitation flow.
- Sessions are never purged until they are read after expiry.
