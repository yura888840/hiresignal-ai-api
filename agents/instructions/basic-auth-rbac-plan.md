# Basic auth review and RBAC test plan

## 1. Architecture overview

- `AppModule` registers `AuthGuard`, then `RolesGuard`, as global `APP_GUARD`s.
- `AuthGuard` decodes `Authorization: Basic`, calls `AuthService` (bcrypt) and sets `request.user`.
- `RolesGuard` compares `user.role` with `@Roles()`.
- `test/helpers/database.ts` imports neither `AuthModule` nor the guards, so no integration test exercises auth.

Baseline: build and type check OK, lint warnings only, 56/56 unit and 95/95 integration tests pass.

## Review findings (observed over HTTP with stubbed services)

| # | Severity | Finding | Observed |
|---|----------|---------|----------|
| 1 | High | `RolesGuard` ignores `@Public()`, so `POST /chat` and `GET /users` are unusable, even for admins | 401 |
| 2 | High | A route without `@Roles` crashes `RolesGuard` (`POST /ingestion/upload`) | 500 |
| 3 | High | Inactive (deleted) users still authenticate | 200 |
| 4 | High | No ownership checks: a candidate can delete another user | 204 |
| 5 | High | `POST /users` is admin-only and the repo has no admin seed or registration | by reading |
| 6 | Medium | Passwords containing `:` are truncated by `split(':')` | 401 |
| 7 | Medium | Credentials without `:` for a known user crash bcrypt | 500 |
| 8 | Low | No `WWW-Authenticate` header; lowercase `basic` rejected | 401 |

Also (by reading):
- `AuthGuard` accepts a null user and leaves rejection to `RolesGuard`.
- Candidates can approve CVs; employers can confirm employers and approve positions.
- Request bodies, including passwords, are logged.
- Swagger has no `addBasicAuth()`; README has no auth docs; `jsonwebtoken` packages are now unused.

## 2. Files to change

Source (needs developer approval):
- `src/auth/guards/auth.guard.ts`: throw 401 on bad credentials; split at the first `:`; reject missing `:`.
- `src/auth/guards/roles.guard.ts`: honor `@Public()`; handle missing `@Roles`.
- `src/auth/auth.service.ts`: reject inactive users.
- `src/ingestion/ingestion.controller.ts`: add `@Roles`.
- `src/users/users.controller.ts`: resolve `@Public()` + `@Roles(ADMIN)` on `GET /users`.
- `src/main.ts`, `README.md`: Swagger Basic auth and docs.

Tests:
- `test/helpers/database.ts`: register `AuthModule` and both guards; bcrypt-hash fixture passwords; add `userWithRole(role)` and `authHeader(user)`.
- The seven controller specs using `DatabaseTestContext`: send credentials and add an `authorization` section.
- `test/chat`, `test/ingestion`: register guards in their own setup.
- New `src/auth/guards/auth.guard.spec.ts`, `roles.guard.spec.ts`, `src/auth/auth.service.spec.ts`.

## 3. Implementation steps

1. Decide the open questions below.
2. Fix findings 1-3, 6 and 7.
3. Extend the test helper.
4. Update existing specs. In users create tests, `repository.count()` must allow for the fixture admin.
5. Add role-matrix and negative tests.
6. Handle ownership (finding 4) as a separate feature.

## 4. Test scenarios

Authentication: valid 200; missing header, Bearer, wrong password, unknown email, inactive user, malformed value all 401; password with `:` succeeds; public routes work anonymously.

Authorization, each route with one allowed role (success) and each disallowed role (403, no state change). A = admin, C = candidate, E = employer. Current decorators:

| Controller | Routes | Roles |
|---|---|---|
| users | create, get by id, set-role | A |
| users | list | Public + A (conflict) |
| users | update, delete, restore | A C E |
| cvs, candidates | all | A C |
| employers, candidate-interests | all | A E |
| job-positions | list, get | A E C |
| job-positions | create, update, approve, delete | A E |
| job-applications | create, list, get, by employer | A E C |
| job-applications | update, delete | A C |
| job-applications | approve | A E |
| chat | post | Public |
| ingestion | upload | none (decide) |

## 5. Risks, assumptions, open questions

- Should `GET /users` be public or admin-only?
- Who may upload documents? Suggested: admin.
- Should candidates approve CVs, and employers confirm themselves or approve positions?
- How is the first admin created?
- If inactive users are rejected, only an admin can restore an account.
- Basic auth sends the password on every request, so HTTPS is required.
- Tests should assert the intended contract, so some will fail until the source is fixed.
- Existing mismatch: user update takes `newName`, but `AGENTS.md` says `name`.
- `UserRole.CANDIDATE` is stored as `CANDATE`; renaming it needs a data migration.
