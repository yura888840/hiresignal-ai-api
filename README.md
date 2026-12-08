## Setup
```
npm install
```

## API DTOs

Each module keeps its request and response DTOs and mapper in its `dto/`
directory. Create and read endpoints return DTOs; user responses contain only
`id`, `name`, and `role`. Candidate requests and responses use `user_id` and
`cv_id`; employer create requests and responses require `user_id`, and employer
updates accept only `verificationStatus`. Job position creation requires
`employer_id`; responses also expose it, and updates preserve the employer.
Job application creation requires numeric `cv_id` and `position_id` and a
valid status; newly created applications are always saved as `DRAFT`.
Responses require both IDs. Updates require a valid status and preserve the
existing relations.
Candidate interest creation requires numeric `employer_id` and `cv_id` and a
boolean `isActive`; new interests are always saved as active. Responses require
both IDs. Updates require `isActive` and preserve both relations. Existing
interests with missing IDs cannot be mapped to responses.
Other relation inputs use objects containing an `id`. CV creation uses a numeric
`candidate_id`, and CV reads expose it; CV updates change only `desiredPosition`,
`skills`, `experience`, or `approvalStatus`, preserving the existing candidate
association. When a candidate is included as an
ID-only relation, its unavailable fields are omitted. Update endpoints accept
their existing field names, including `name` for users;
user roles are changed through the separate set-role endpoint.

DTO types and Swagger annotations do not validate incoming requests at runtime.