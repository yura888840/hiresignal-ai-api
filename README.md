## Chunking Strategy

The project includes an assistant for filling out resumes (and job applications).

I plan to upload documents of varying lengths, such as website instructions—some may be quite long, others shorter.

Additionally, there will be articles of significant length covering topics like resumes, best practices for completing them, and job vacancy information.

Some sections may be larger than others.

Selected strategy: 
Fixed-size chunking with overlap

## Setup

Copy `.env example` into `.env`.

Adjust Gemini API keys. To obtain Gemini API key, please visit: https://aistudio.google.com/api-keys

To obtain OpenAI API key, please visit : https://platform.openai.com/settings/organization/api-keys

```
npm install
```

Than
```
npm run start:dev
```
to run project in dev mode

## Authentication

Every route except `POST /chat` requires HTTP Basic authentication with the
user's email and password, so serve the API over HTTPS outside local
development:

```
curl -u user@example.com:Password1 http://localhost:3000/job-positions
```

Missing or invalid credentials, including those of deactivated users, return
401. A role that is not allowed on the route returns 403. Allowed roles are
declared with `@Roles()` on each controller method; a route with neither
`@Roles()` nor `@Public()` is denied to everyone.

## Vector search

Configure `QDRANT_URL`, `KNOWLEDGE_DB_COLLECTION_NAME`, and `TOP_K_VALUE`
(a positive integer). For scored search the collection must already exist and
use vectors compatible with the supplied embedding.

`VectorStorageService.getRelevantChunks(text)` remains the text-based search.
For an existing numeric embedding, inject `QdrantClient` from
`src/vector-storage/clients/qdrant.client` via `VectorStorageModule` and call
`search(embedding: number[]): Promise<SearchResponseDto>`. It returns
`{ chunks: [{ chunk: string, score: number }] }` in Qdrant's result order,
including an empty array when there are no matches. The client queries the
default vector and reads the `content` payload stored by `QdrantVectorStore`.
HTTP failures and malformed responses reject the promise.
