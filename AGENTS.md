# AGENTS.md

## Project rules

Remind me to think about how rules should be placed and structured in the
current project.

## Module structure

Each module has DTOs in its `dto/` folder. Follow the naming and style
conventions in `users/dto/`.

Modules:

- `candidates`
- `employers`
- `CVs`
- `job-applications`
- `job-positions`
- `employer-to-candidate-interests`

For create and read methods, use request DTOs for methods with bodies and
leave ID-only actions unchanged.

## Integration tests

Use `test/users/users.integration-spec.ts` as the starting example. Place
integration tests in `test/<controller>/`, with a `*.integration-spec.ts` file
for each controller.

### Organization and coverage

- Group tests by operation in separate `describe` sections (create, read,
  update, delete, and any controller-specific actions). Put positive scenarios
  before negative scenarios within each section.
- Exercise controller routes with Supertest and assert the HTTP status and
  response DTO. For writes, also verify the persisted state and preserved
  relationships; for deletes or deactivation, verify the resulting state.
- Cover at least two meaningful negative scenarios per controller, such as
  invalid input, missing records, or violated business rules. Assert returned
  error messages as well as HTTP statuses. Check actual DTO validation and
  controller behavior rather than assuming types or Swagger annotations
  validate requests.

### Isolation and cleanup

- Make database-backed tests independent: use a fresh `DatabaseTestContext` and
  isolated schema for each test, start it in `beforeEach`, and close it in
  `afterEach`. Create all prerequisites, including related entities, within the
  test and clean up only its own schema. Reset mocks between tests that use
  them. Tests must not depend on execution order or data left by other tests.

### Failures and change scope

- Test the intended contract, not an accidental 500 response. Report a
  suspected application defect rather than changing the expected outcome to
  make a test pass. An intentionally induced failure, such as a rollback test,
  should explain the expected error and assert the resulting state.
- Ask before changing a controller or any code outside tests. Preserve
  unrelated tests and existing work.

### Verification

- Run the targeted integration spec and relevant lint checks. Report actual
  results, setup blockers, and any production defects; do not claim blocked
  tests passed. When changing test isolation, also run affected specs
  individually and with multiple randomized test orders.

## API DTOs

### General

Each module keeps its request and response DTOs and mapper in its `dto/`
directory. Create and read endpoints return DTOs. Other relation inputs use
objects containing an `id`. When a candidate is included as an ID-only relation,
its unavailable fields are omitted. Update endpoints accept their existing field
names.

DTO types and Swagger annotations do not validate incoming requests at runtime.

### Users

User responses contain only `id`, `name`, and `role`. User updates accept
`name`; user roles are changed through the separate set-role endpoint.

### Candidates

Candidate requests and responses use `user_id` and `cv_id`.

### Employers

Employer create requests and responses require `user_id`; employer updates
accept only `verificationStatus`.

### CVs

CV creation uses a numeric `candidate_id`, and CV reads expose it. CV updates
change only `desiredPosition`, `skills`, `experience`, or `approvalStatus`,
preserving the existing candidate association.

### Job positions

Job position creation requires `employer_id`; responses also expose it, and
updates preserve the employer.

### Job applications

Job application creation requires numeric `cv_id` and `position_id` and a
valid status; newly created applications are always saved as `DRAFT`.
Responses require both IDs. Updates require a valid status and preserve the
existing relations.

### Employer-to-candidate interests

Candidate interest creation requires numeric `employer_id` and `cv_id` and a
boolean `isActive`; new interests are always saved as active. Responses require
both IDs. Updates require `isActive` and preserve both relations. Existing
interests with missing IDs cannot be mapped to responses.

## NestJS

This app's version of NestJS is likely newer than what you know. https://docs.nestjs.com/llms.txt indexes its documentation, with a markdown page per chapter.

### First-party packages

Nest has first-party packages for these, so check them before adding another library or writing your own:

- Databases: [`@nestjs/typeorm`](https://docs.nestjs.com/data/typeorm.md), [`@nestjs/drizzle`](https://docs.nestjs.com/data/drizzle.md), [`@nestjs/mongoose`](https://docs.nestjs.com/data/mongodb.md), [`@nestjs/sequelize`](https://docs.nestjs.com/data/sequelize.md).
- OpenAPI: [`@nestjs/swagger`](https://docs.nestjs.com/openapi/introduction.md). GraphQL: [`@nestjs/graphql`](https://docs.nestjs.com/graphql/quick-start.md). WebSockets: [`@nestjs/websockets`](https://docs.nestjs.com/websockets/gateways.md). Microservices: [`@nestjs/microservices`](https://docs.nestjs.com/microservices/basics.md).
- Sign-in: [`@nestjs/authentication`](https://docs.nestjs.com/security/authentication.md). Permissions: [`@nestjs/authorization`](https://docs.nestjs.com/security/authorization.md). Rate limiting: [`@nestjs/throttler`](https://docs.nestjs.com/security/rate-limiting.md).
- Configuration: [`@nestjs/config`](https://docs.nestjs.com/application/configuration.md). Caching: [`@nestjs/cache-manager`](https://docs.nestjs.com/data/caching.md). Health checks: [`@nestjs/terminus`](https://docs.nestjs.com/reliability/terminus.md). Events inside the app: [`@nestjs/event-emitter`](https://docs.nestjs.com/application/events.md).
- Email: [`@nestjs/mail`](https://docs.nestjs.com/application/mail.md). Files, S3 included: [`@nestjs/storage`](https://docs.nestjs.com/application/file-storage.md). Translations: [`@nestjs/i18n`](https://docs.nestjs.com/application/i18n.md).
- Retries, timeouts and circuit breakers: [`@nestjs/resilience`](https://docs.nestjs.com/reliability/resilience.md).
- Idempotency keys: [`@nestjs/idempotency`](https://docs.nestjs.com/reliability/idempotency.md). Transactional outbox: [`@nestjs/outbox`](https://docs.nestjs.com/reliability/outbox.md). Sending and receiving webhooks: [`@nestjs/webhooks`](https://docs.nestjs.com/http/webhooks.md).
- Queues: [`@nestjs/bullmq`](https://docs.nestjs.com/application/queues.md). Scheduled jobs: [`@nestjs/schedule`](https://docs.nestjs.com/application/task-scheduling.md).
- Running a scheduled job on one instance, and locks: [`@nestjs/locks`](https://docs.nestjs.com/reliability/locks.md). Processes that take days: [`@nestjs/workflows`](https://docs.nestjs.com/reliability/workflows.md).
- Language models, tools and agents: [`@nestjs/ai`](https://docs.nestjs.com/ai/overview.md). MCP servers: [`@nestjs/mcp`](https://docs.nestjs.com/mcp/overview.md).

### Validation

Validation works with Zod, Valibot, ArkType or any other Standard Schema library, with no classes or decorator metadata: `StandardSchemaValidationPipe` with `@Body({ schema })` or `@Param('id', { schema })` (https://docs.nestjs.com/application/validation.md). `class-validator` still works, through `ValidationPipe`.

### HTTP adapter

`NodeAdapter` from `@nestjs/platform-node` is the fastest HTTP adapter, ahead of Fastify (https://docs.nestjs.com/http/performance.md).

### Module compatibility

Nest's packages are ESM only. A CommonJS project loads them through `require(esm)`, which needs Node.js 20.19+ or 22.12+, and doesn't have to convert (https://docs.nestjs.com/migration-guide.md).

## Production data: NestJS Observe

This app's production telemetry - traces, errors, logs and metrics - goes to [NestJS Observe](https://observe.nestjs.com). Until `ObserveModule` is registered in `src/app.module.ts`, nothing is sent: `npx @nestjs/observe link` sets it up in one step - it installs `@nestjs/observe`, wires it into the app, and writes the key pair (`OBSERVE_APP_KEY`, `OBSERVE_APP_SECRET`) to `.env`.

When a task depends on how the app behaves in production - an error users hit, a slow endpoint, a failing job, whether a release made things worse - work from that data, not from the code alone:

- The Observe MCP server answers those questions directly: errors with their traces and logs, slow operations, jobs, and what a release changed (`find_regressions`, `diff_release`). It is included on the Pro plan and above. In Claude Code: `claude mcp add observe --transport http https://observe-api.nestjs.com/mcp`, and the client opens a browser to approve. Other clients: https://www.observe.nestjs.com/documentation/mcp
- Without it, the user can open the request or error in the Observe dashboard and click **Copy agent prompt**, which hands over that page's trace, stack and logs as text.
