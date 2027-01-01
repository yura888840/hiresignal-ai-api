Still open

- No ownership checks: any candidate or employer can still update or delete another user. This is the most serious remaining gap.

- No first admin: creating users is admin-only and nothing seeds an admin, so a fresh database is unusable.

- Approval rules: candidates can approve CVs, and employers can confirm employers and approve positions. The tests reflect these current rules, so confirm they are intended.

- Password logging: request bodies, including passwords, are still written to the logs.

- CI coverage: CI doesn't run the integration tests, so it won't catch auth regressions.

- Minor: there is no WWW-Authenticate header, and a lowercase basic scheme is rejected.

- Type errors: a full type check reports three errors in test files, all present before this change.


There's also an untracked agents/instructions/basic-auth-rbac-plan.md in the repo that I didn't create, so check it before committing. The plan I wrote describes the code as it was before these fixes.