# BigGift E2E API report — 2026-12-16 05:58

Target: `http://localhost:8000` · 1020 tests · 1019 passed · 0 failed · 1 skipped · 1210 requests to 406 endpoints

| Module | Total | Passed | Failed | Skipped |
|---|---:|---:|---:|---:|
| access-matrix | 759 | 758 | 0 | 1 |
| admin-ops | 75 | 75 | 0 | 0 |
| auth | 31 | 31 | 0 | 0 |
| categories | 19 | 19 | 0 | 0 |
| client-admin | 58 | 58 | 0 | 0 |
| content | 39 | 39 | 0 | 0 |
| products | 35 | 35 | 0 | 0 |
| rbac-integrity | 4 | 4 | 0 | 0 |

| Case type | Passed | Failed |
|---|---:|---:|
| positive | 143 | 0 |
| negative | 127 | 0 |
| edge | 16 | 0 |
| security | 733 | 0 |

## Failures

None.

## Server errors (5xx)

None.

## All cases

| Module | Test | Type | Result |
|---|---|---|---|
| auth | Each demo account can log in on its own login endpoint | positive | passed |
| auth | Each demo account can log in on its own login endpoint | positive | passed |
| auth | Each demo account can log in on its own login endpoint | positive | passed |
| auth | Each demo account can log in on its own login endpoint | positive | passed |
| auth | Each demo account can log in on its own login endpoint | positive | passed |
| auth | A role's token opens that role's own profile endpoint | positive | passed |
| auth | A role's token opens that role's own profile endpoint | positive | passed |
| auth | A role's token opens that role's own profile endpoint | positive | passed |
| auth | A role's token opens that role's own profile endpoint | positive | passed |
| auth | Wrong password is rejected with 401 and no token | negative | passed |
| auth | Wrong password is rejected with 401 and no token | negative | passed |
| auth | Wrong password is rejected with 401 and no token | negative | passed |
| auth | Wrong password is rejected with 401 and no token | negative | passed |
| auth | Wrong password is rejected with 401 and no token | negative | passed |
| auth | Unknown email gets the same 401 as a wrong password (no user enumeration) | negative | passed |
| auth | Malformed login bodies get 4xx, never 5xx | negative | passed |
| auth | Malformed login bodies get 4xx, never 5xx | negative | passed |
| auth | Malformed login bodies get 4xx, never 5xx | negative | passed |
| auth | Malformed login bodies get 4xx, never 5xx | negative | passed |
| auth | Malformed login bodies get 4xx, never 5xx | negative | passed |
| auth | SQL-injection style email does not log in or crash | security | passed |
| auth | Valid credentials on another role's login endpoint are refused | security | passed |
| auth | Valid credentials on another role's login endpoint are refused | security | passed |
| auth | Valid credentials on another role's login endpoint are refused | security | passed |
| auth | Valid credentials on another role's login endpoint are refused | security | passed |
| auth | Valid credentials on another role's login endpoint are refused | security | passed |
| auth | Malformed / forged tokens are rejected with 401 | security | passed |
| auth | Malformed / forged tokens are rejected with 401 | security | passed |
| auth | Malformed / forged tokens are rejected with 401 | security | passed |
| auth | Admin endpoint without a token is rejected | security | passed |
| auth | Brute force is throttled: the 6th rapid attempt on a login endpoint gets 429 | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Operation refuses anonymous callers | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | skipped |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Normal user cannot call admin / client-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Client admin cannot call platform-admin operations | security | passed |
| access-matrix | Admin-area reads that client admins use (own staff, scoped analytics, themes) load without error | positive | passed |
| access-matrix | Admin-area reads that client admins use (own staff, scoped analytics, themes) load without error | positive | passed |
| access-matrix | Admin-area reads that client admins use (own staff, scoped analytics, themes) load without error | positive | passed |
| access-matrix | Admin-area reads that client admins use (own staff, scoped analytics, themes) load without error | positive | passed |
| access-matrix | Admin-area reads that client admins use (own staff, scoped analytics, themes) load without error | positive | passed |
| access-matrix | Admin-area reads that client admins use (own staff, scoped analytics, themes) load without error | positive | passed |
| access-matrix | Admin-area reads that client admins use (own staff, scoped analytics, themes) load without error | positive | passed |
| access-matrix | Admin-area reads that client admins use (own staff, scoped analytics, themes) load without error | positive | passed |
| access-matrix | Admin-area reads that client admins use (own staff, scoped analytics, themes) load without error | positive | passed |
| access-matrix | Admin-area reads that client admins use (own staff, scoped analytics, themes) load without error | positive | passed |
| access-matrix | Admin-area reads that client admins use (own staff, scoped analytics, themes) load without error | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Admin list / dashboard endpoint returns 2xx | positive | passed |
| access-matrix | Client-admin (or, for employee screens, employee) list endpoint returns 2xx | positive | passed |
| access-matrix | Client-admin (or, for employee screens, employee) list endpoint returns 2xx | positive | passed |
| access-matrix | Client-admin (or, for employee screens, employee) list endpoint returns 2xx | positive | passed |
| access-matrix | Client-admin (or, for employee screens, employee) list endpoint returns 2xx | positive | passed |
| access-matrix | Client-admin (or, for employee screens, employee) list endpoint returns 2xx | positive | passed |
| access-matrix | Client-admin (or, for employee screens, employee) list endpoint returns 2xx | positive | passed |
| access-matrix | Client-admin (or, for employee screens, employee) list endpoint returns 2xx | positive | passed |
| access-matrix | Client-admin (or, for employee screens, employee) list endpoint returns 2xx | positive | passed |
| access-matrix | Client-admin (or, for employee screens, employee) list endpoint returns 2xx | positive | passed |
| access-matrix | Client-admin (or, for employee screens, employee) list endpoint returns 2xx | positive | passed |
| access-matrix | Client-admin (or, for employee screens, employee) list endpoint returns 2xx | positive | passed |
| access-matrix | Client-admin (or, for employee screens, employee) list endpoint returns 2xx | positive | passed |
| rbac-integrity | Every permission code checked by a route exists in the permissions table | positive | passed |
| rbac-integrity | Admin and client-admin demo accounts hold a role (otherwise every RBAC check is 403) | positive | passed |
| rbac-integrity | Admin and client-admin demo accounts hold a role (otherwise every RBAC check is 403) | positive | passed |
| rbac-integrity | The unauthenticated /auth/temp-fix-user-8 role-escalation endpoint is gone | security | passed |
| categories | Create → list → get → rename a category | positive | passed |
| categories | An inactive category does not appear in the public category list | positive | passed |
| categories | Category image upload is saved and the returned URL serves the file | positive | passed |
| categories | Uploading a text file as a category image is rejected with 4xx | negative | passed |
| categories | A second category with the same name is refused (4xx, not 5xx) | negative | passed |
| categories | Missing / blank / wrong-typed category fields are rejected with 422/400 | negative | passed |
| categories | Missing / blank / wrong-typed category fields are rejected with 422/400 | negative | passed |
| categories | Missing / blank / wrong-typed category fields are rejected with 422/400 | negative | passed |
| categories | Missing / blank / wrong-typed category fields are rejected with 422/400 | negative | passed |
| categories | Missing / blank / wrong-typed category fields are rejected with 422/400 | negative | passed |
| categories | A 300-character name is refused cleanly (4xx), not a DB error | edge | passed |
| categories | Unicode name round-trips; HTML is stored as text, not executed | edge | passed |
| categories | Get / update / delete of a missing category → 404 | negative | passed |
| categories | Get / update / delete of a missing category → 404 | negative | passed |
| categories | Get / update / delete of a missing category → 404 | negative | passed |
| categories | Create → get → update → delete a subcategory | positive | passed |
| categories | Subcategory for a non-existent category → 404/400, not 500 | negative | passed |
| categories | Same subcategory name twice in one category is refused | negative | passed |
| categories | Deleting a category deactivates it and removes it from the public list | positive | passed |
| products | Create an option with values and attach it to a subcategory | positive | passed |
| products | Option with blank name → 422 | negative | passed |
| products | Adding a duplicate option value is refused or de-duplicated, never 500 | edge | passed |
| products | Step 1 → 2 → 3 (image) → 4 (branding) → publish; product shows publicly | positive | passed |
| products | Unpublishing a product keeps it in admin but hides it from the public site | positive | passed |
| products | Publishing a product without description/images is refused with 4xx | negative | passed |
| products | Step 1 with no option values selected → 422 | negative | passed |
| products | Step 1 rejects invalid input | negative | passed |
| products | Step 1 rejects invalid input | negative | passed |
| products | Step 1 rejects invalid input | negative | passed |
| products | Step 1 rejects invalid input | negative | passed |
| products | Step 1 rejects invalid input | negative | passed |
| products | Step 1 rejects invalid input | negative | passed |
| products | Step 1 rejects invalid input | negative | passed |
| products | Step 1 rejects invalid input | negative | passed |
| products | Step 1 rejects invalid input | negative | passed |
| products | Step 1 rejects invalid input | negative | passed |
| products | Subcategory that belongs to a different category is rejected | negative | passed |
| products | Step 2 without full_description → 422 | negative | passed |
| products | Step 2 with a description under 50 characters → 422 | negative | passed |
| products | Step 3 refuses a text file disguised as PNG | negative | passed |
| products | Step 3 refuses a PDF | negative | passed |
| products | An image over the 10 MB limit is refused with 413/400 | edge | passed |
| products | An uploaded image can be deleted | positive | passed |
| products | Wizard steps on a non-existent product → 404 | negative | passed |
| products | Wizard steps on a non-existent product → 404 | negative | passed |
| products | Wizard steps on a non-existent product → 404 | negative | passed |
| products | Branding area outside 0–100 % or negative price is refused | negative | passed |
| products | Admin product list paginates and searches | positive | passed |
| products | Odd paging values are handled (4xx or empty page), never 500 | edge | passed |
| products | Odd paging values are handled (4xx or empty page), never 500 | edge | passed |
| products | Odd paging values are handled (4xx or empty page), never 500 | edge | passed |
| products | Odd paging values are handled (4xx or empty page), never 500 | edge | passed |
| products | Odd paging values are handled (4xx or empty page), never 500 | edge | passed |
| products | A branding area cannot reference an image that belongs to another product | security | passed |
| content | Blog: step 1 → step 2 images (saved locally) → step 3 schedule → visible in list | positive | passed |
| content | Blog step 1 can be edited | positive | passed |
| content | Blog step 1 rejects missing title / invalid target page | negative | passed |
| content | Blog step 1 rejects missing title / invalid target page | negative | passed |
| content | Blog step 1 rejects missing title / invalid target page | negative | passed |
| content | Blog step 1 rejects missing title / invalid target page | negative | passed |
| content | Blog step 1 rejects missing title / invalid target page | negative | passed |
| content | Blog CTA link refuses javascript:, data: and protocol-relative URLs | security | passed |
| content | Blog CTA link refuses javascript:, data: and protocol-relative URLs | security | passed |
| content | Blog CTA link refuses javascript:, data: and protocol-relative URLs | security | passed |
| content | Blog CTA link refuses javascript:, data: and protocol-relative URLs | security | passed |
| content | Blog CTA link accepts site paths and https URLs | positive | passed |
| content | Blog CTA link accepts site paths and https URLs | positive | passed |
| content | Blog CTA link accepts site paths and https URLs | positive | passed |
| content | Blog schedule with end date before start date is refused | negative | passed |
| content | Blog step 2 refuses a non-image file | negative | passed |
| content | Blog endpoints on a missing id → 404 | negative | passed |
| content | Bulk deactivate then bulk delete two blogs | positive | passed |
| content | Bulk actions with [] or unknown ids are handled (4xx or no-op), never 500 | edge | passed |
| content | An active blog appears on the public blog endpoint | positive | passed |
| content | Banner: step 1 → images → active window → listed | positive | passed |
| content | Banner step 1 rejects bad target page, missing title and javascript: URLs | negative | passed |
| content | Banner step 1 rejects bad target page, missing title and javascript: URLs | negative | passed |
| content | Banner step 1 rejects bad target page, missing title and javascript: URLs | negative | passed |
| content | Banner window with end before start is refused | negative | passed |
| content | Banner bulk status + delete | positive | passed |
| content | Case study: create → upload banner/thumbnail → publish → list → delete | positive | passed |
| content | Case study without a required field → 422 | negative | passed |
| content | Case study without a required field → 422 | negative | passed |
| content | Case study without a required field → 422 | negative | passed |
| content | Case study without a required field → 422 | negative | passed |
| content | Case study without a required field → 422 | negative | passed |
| content | Two case studies with the same explicit slug → 4xx, not 500 | negative | passed |
| content | Negative budget / employee count is refused | edge | passed |
| content | Negative budget / employee count is refused | edge | passed |
| content | Catalogue: create → upload PDF + thumbnail (saved locally) → publish → delete | positive | passed |
| content | Catalogue PDF upload refuses a PNG | negative | passed |
| content | Catalogue with an unknown category → 4xx | negative | passed |
| content | Duplicate catalogue slug → 4xx, not 500 | negative | passed |
| admin-ops | Theme: step 1 → thumbnail → products → validate → publish → unpublish | positive | passed |
| admin-ops | Theme step 1 validates name/description/type | negative | passed |
| admin-ops | Theme step 1 validates name/description/type | negative | passed |
| admin-ops | Theme step 1 validates name/description/type | negative | passed |
| admin-ops | Theme step 1 validates name/description/type | negative | passed |
| admin-ops | Adding unknown product ids to a theme is refused | negative | passed |
| admin-ops | A theme with no products/thumbnail cannot be published | negative | passed |
| admin-ops | Theme thumbnail refuses a non-image | negative | passed |
| admin-ops | Theme endpoints on a missing id → 404 | negative | passed |
| admin-ops | Content: draft → submit → approve → publish → versions → unpublish | positive | passed |
| admin-ops | Publishing a draft that was never approved is refused | negative | passed |
| admin-ops | Submitting content without meta title/description is refused with 400 | negative | passed |
| admin-ops | Rejecting without a reason → 422 | negative | passed |
| admin-ops | Duplicate content slug → 4xx, not 500 | negative | passed |
| admin-ops | Rollback to a version that does not exist → 404/400 | edge | passed |
| admin-ops | Media: upload image (stored locally) → list → get → delete | positive | passed |
| admin-ops | Media upload refuses executables, HTML and script-bearing SVG | negative | passed |
| admin-ops | Media upload refuses executables, HTML and script-bearing SVG | negative | passed |
| admin-ops | Media upload refuses executables, HTML and script-bearing SVG | negative | passed |
| admin-ops | Media get/delete on missing id → 404 | negative | passed |
| admin-ops | Platform admin (role grants VENDOR:*): create → update → logo → stats → suspend → activate | positive | passed |
| admin-ops | An admin whose role lacks VENDOR / PRODUCT_REQUEST permissions is refused (403, not 422) | security | passed |
| admin-ops | An admin whose role lacks VENDOR / PRODUCT_REQUEST permissions is refused (403, not 422) | security | passed |
| admin-ops | An admin whose role lacks VENDOR / PRODUCT_REQUEST permissions is refused (403, not 422) | security | passed |
| admin-ops | An admin whose role lacks VENDOR / PRODUCT_REQUEST permissions is refused (403, not 422) | security | passed |
| admin-ops | An admin whose role lacks VENDOR / PRODUCT_REQUEST permissions is refused (403, not 422) | security | passed |
| admin-ops | An admin whose role lacks VENDOR / PRODUCT_REQUEST permissions is refused (403, not 422) | security | passed |
| admin-ops | A client admin cannot list or create other clients | security | passed |
| admin-ops | Second client with the same slug → 4xx | negative | passed |
| admin-ops | Client create validates required fields, slug format and email | negative | passed |
| admin-ops | Client create validates required fields, slug format and email | negative | passed |
| admin-ops | Client create validates required fields, slug format and email | negative | passed |
| admin-ops | Client create validates required fields, slug format and email | negative | passed |
| admin-ops | Public 'become a client' application → admin rejects with reason | positive | passed |
| admin-ops | Client endpoints on missing id → 404 | negative | passed |
| admin-ops | Admin user: create → get → update → deactivate → delete | positive | passed |
| admin-ops | Admin user create rejects duplicates, bad email, weak password, missing name | negative | passed |
| admin-ops | Admin user create rejects duplicates, bad email, weak password, missing name | negative | passed |
| admin-ops | Admin user create rejects duplicates, bad email, weak password, missing name | negative | passed |
| admin-ops | Admin user create rejects duplicates, bad email, weak password, missing name | negative | passed |
| admin-ops | A super admin cannot delete their own account | security | passed |
| admin-ops | Admin creates an employee for a client | positive | passed |
| admin-ops | Bulk employee upload with a non-CSV/Excel file is refused | negative | passed |
| admin-ops | Bulk upload with invalid rows reports row errors instead of failing the whole file with 500 | edge | passed |
| admin-ops | Employee CSV template and user export download | positive | passed |
| admin-ops | Role: create → grant permissions → sync → update → delete | positive | passed |
| admin-ops | Duplicate role code → 4xx | negative | passed |
| admin-ops | The built-in PLATFORM_ADMIN role cannot be deleted | security | passed |
| admin-ops | A platform admin (non-super) cannot create a super user | security | passed |
| admin-ops | Lead: public capture → assign → status → enquiry → convert | positive | passed |
| admin-ops | Lead capture without consent is refused | negative | passed |
| admin-ops | Unknown lead status → 422 | negative | passed |
| admin-ops | Public enquiry form → visible to admin → reply | positive | passed |
| admin-ops | Settings list → update one non-secret setting → restore | positive | passed |
| admin-ops | Updating an unknown setting key → 404 | negative | passed |
| admin-ops | Admin profile update + photo upload | positive | passed |
| admin-ops | Profile photo refuses a PDF | negative | passed |
| admin-ops | Order actions on a missing order → 404 (not 500) | negative | passed |
| admin-ops | Order actions on a missing order → 404 (not 500) | negative | passed |
| admin-ops | Order actions on a missing order → 404 (not 500) | negative | passed |
| admin-ops | Order actions on a missing order → 404 (not 500) | negative | passed |
| admin-ops | Order actions on a missing order → 404 (not 500) | negative | passed |
| admin-ops | Mark shipped without courier / tracking → 422 | negative | passed |
| admin-ops | Export job can be requested for each domain | positive | passed |
| admin-ops | Export job can be requested for each domain | positive | passed |
| admin-ops | Export job can be requested for each domain | positive | passed |
| admin-ops | Export job can be requested for each domain | positive | passed |
| admin-ops | Export job can be requested for each domain | positive | passed |
| admin-ops | Customers and employees cannot export platform data | security | passed |
| admin-ops | Customers and employees cannot export platform data | security | passed |
| admin-ops | Client admin cannot export the platform user table | security | passed |
| admin-ops | Export of an unknown domain → 4xx | negative | passed |
| admin-ops | Dashboard metrics accept common date windows | positive | passed |
| admin-ops | Dashboard metrics accept common date windows | positive | passed |
| admin-ops | Dashboard metrics accept common date windows | positive | passed |
| client-admin | Client admin sees own info, profile and stats | positive | passed |
| client-admin | Client admin updates own company profile | positive | passed |
| client-admin | Profile update rejects negative threshold, script URL, over-long phone | negative | passed |
| client-admin | Profile update rejects negative threshold, script URL, over-long phone | negative | passed |
| client-admin | Profile update rejects negative threshold, script URL, over-long phone | negative | passed |
| client-admin | Client admin curates a product for their store, then removes it | positive | passed |
| client-admin | Curating unknown / empty / negative product ids is refused | negative | passed |
| client-admin | Curating unknown / empty / negative product ids is refused | negative | passed |
| client-admin | Curating unknown / empty / negative product ids is refused | negative | passed |
| client-admin | Curating the same product twice does not error or duplicate | edge | passed |
| client-admin | Employee browses their company's curated catalogue | positive | passed |
| client-admin | An employee cannot change the company's curated store | security | passed |
| client-admin | Client requests a new product → admin sees it → admin approves → client sees status | positive | passed |
| client-admin | Product request validates name, description and price | negative | passed |
| client-admin | Product request validates name, description and price | negative | passed |
| client-admin | Product request validates name, description and price | negative | passed |
| client-admin | Product request validates name, description and price | negative | passed |
| client-admin | Admin cannot set an unknown request status | negative | passed |
| client-admin | Client admin cannot credit their own wallet via /purchase with a made-up payment reference | security | passed |
| client-admin | Client admin cannot use the admin direct-credit endpoint | security | passed |
| client-admin | Admin credits client wallet → client allocates points to an employee → balances move | positive | passed |
| client-admin | Allocation with zero / negative / non-numeric amount is refused | negative | passed |
| client-admin | Allocation with zero / negative / non-numeric amount is refused | negative | passed |
| client-admin | Allocation with zero / negative / non-numeric amount is refused | negative | passed |
| client-admin | Allocating more than the wallet holds is refused and nothing moves | negative | passed |
| client-admin | Client admin cannot allocate points to a user who is not their employee | security | passed |
| client-admin | Bulk allocation to employees | positive | passed |
| client-admin | Bulk allocation with no employees is refused | edge | passed |
| client-admin | Client raises a top-up request → admin sees pending → admin approves | positive | passed |
| client-admin | Top-up request with a negative amount is refused | negative | passed |
| client-admin | Client generates a voucher → employee redeems it once → second redeem refused | positive | passed |
| client-admin | Voucher generation rejects zero/negative amounts and absurd counts | negative | passed |
| client-admin | Voucher generation rejects zero/negative amounts and absurd counts | negative | passed |
| client-admin | Voucher generation rejects zero/negative amounts and absurd counts | negative | passed |
| client-admin | Voucher generation rejects zero/negative amounts and absurd counts | negative | passed |
| client-admin | Redeeming a made-up voucher code is refused | negative | passed |
| client-admin | Client wallet tracker metrics and an employee's history | positive | passed |
| client-admin | Client admin cannot read the history of an employee outside their organisation | security | passed |
| client-admin | Client admin creates an employee (vendor_id from their session) and lists them | positive | passed |
| client-admin | Creating an employee with an existing email is refused | negative | passed |
| client-admin | Client admin cannot list platform users or another client | security | passed |
| client-admin | Client admin gets 404/403 for an order id that is not theirs | security | passed |
| client-admin | Client admin order list loads | positive | passed |
| client-admin | Employees may read their company's public info (branding for their store) — by design | positive | passed |
| client-admin | An employee cannot open client-admin endpoints | security | passed |
| client-admin | An employee cannot open client-admin endpoints | security | passed |
| client-admin | An employee cannot open client-admin endpoints | security | passed |
| client-admin | An employee cannot open client-admin endpoints | security | passed |
| client-admin | A client admin's import can be read by them, and by nobody outside the company (404) | security | passed |
| client-admin | Platform admins (all clients) and client admins (own company) get points + voucher metrics | positive | passed |
| client-admin | Platform admins (all clients) and client admins (own company) get points + voucher metrics | positive | passed |
| client-admin | Platform admins (all clients) and client admins (own company) get points + voucher metrics | positive | passed |
| client-admin | Platform-wide totals are at least the single client's totals; ?vendor_id narrows to that client | positive | passed |
| client-admin | Customers and employees cannot read company wallet metrics | security | passed |
| client-admin | Customers and employees cannot read company wallet metrics | security | passed |
| client-admin | Employee sees only their wallet; client admin only their company; platform admin can filter by client | positive | passed |
| client-admin | A customer has no wallet ledger to read | security | passed |
| client-admin | ?vendor_id is ignored for client admins: they never see another client's ledger | security | passed |
